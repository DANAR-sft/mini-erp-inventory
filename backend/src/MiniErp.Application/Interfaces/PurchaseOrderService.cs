using Microsoft.EntityFrameworkCore;
using MiniErp.Application.DTOs;
using MiniErp.Application.Interfaces;
using MiniErp.Domain.Entities;
using MiniErp.Domain.Enums;
using MiniErp.Domain.Exceptions;

namespace MiniErp.Application.Services;

public class PurchaseOrderService : IPurchaseOrderService
{
    private readonly IApplicationDbContext _context;

    public PurchaseOrderService(IApplicationDbContext context)
    {
        _context = context;
    }

    public async Task<PagedResult<PurchaseOrderSummaryDto>> GetPurchaseOrdersAsync(PurchaseOrderQueryDto query, CancellationToken ct = default)
    {
        var page = Math.Max(1, query.Page);
        var pageSize = Math.Clamp(query.PageSize, 1, 100);

        var baseQuery = _context.PurchaseOrders
            .AsNoTracking()
            .Include(po => po.Supplier)
            .Include(po => po.TargetWarehouse)
            .Include(po => po.Items)
            .AsQueryable();

        if (query.Status.HasValue)
            baseQuery = baseQuery.Where(po => po.Status == query.Status.Value);

        if (query.SupplierId.HasValue)
            baseQuery = baseQuery.Where(po => po.SupplierId == query.SupplierId.Value);

        if (!string.IsNullOrWhiteSpace(query.Search))
        {
            var term = query.Search.Trim().ToLower();
            baseQuery = baseQuery.Where(po =>
                po.PoNumber.ToLower().Contains(term) ||
                po.Supplier.Name.ToLower().Contains(term));
        }

        var totalCount = await baseQuery.CountAsync(ct);

        var items = await baseQuery
            .OrderByDescending(po => po.OrderDate)
            .Skip((page - 1) * pageSize)
            .Take(pageSize)
            .Select(po => new PurchaseOrderSummaryDto(
                po.Id,
                po.PoNumber,
                po.Supplier.Name,
                po.TargetWarehouse.Code,
                po.TargetWarehouse.Name,
                po.Status.ToString(),
                po.Items.Count,
                po.SubTotal,
                po.TaxAmount,
                po.GrandTotal,
                po.OrderDate,
                po.ReceivedAt))
            .ToListAsync(ct);

        return new PagedResult<PurchaseOrderSummaryDto>(items, totalCount, page, pageSize);
    }

    public async Task<PurchaseOrderDetailDto> GetPurchaseOrderByIdAsync(Guid id, CancellationToken ct = default)
    {
        var po = await _context.PurchaseOrders
            .AsNoTracking()
            .Include(p => p.Supplier)
            .Include(p => p.TargetWarehouse)
            .Include(p => p.Items)
                .ThenInclude(i => i.Product)
            .FirstOrDefaultAsync(p => p.Id == id, ct)
            ?? throw new KeyNotFoundException("Purchase Order tidak ditemukan.");

        return MapToDetailDto(po);
    }

    public async Task<PurchaseOrderDetailDto> CreatePurchaseOrderAsync(CreatePurchaseOrderRequest request, CancellationToken ct = default)
    {
        if (request.Items is null || request.Items.Count == 0)
            throw new DomainException("Purchase Order wajib memiliki minimal 1 item barang.");

        if (request.TaxRate < 0 || request.TaxRate > 1)
            throw new DomainException("Tarif pajak harus berada di antara 0 dan 1 (contoh: 0.11 untuk 11%).");

        if (request.Items.Any(i => i.Quantity <= 0))
            throw new DomainException("Kuantitas setiap item barang harus lebih dari 0.");

        if (request.Items.Any(i => i.UnitCost < 0))
            throw new DomainException("Harga satuan barang tidak boleh negatif.");

        var duplicateProducts = request.Items
            .GroupBy(i => i.ProductId)
            .Any(g => g.Count() > 1);

        if (duplicateProducts)
            throw new DomainException("Terdapat produk duplikat dalam daftar item PO. Silakan gabungkan kuantitasnya.");

        var supplierExists = await _context.Suppliers.AnyAsync(s => s.Id == request.SupplierId, ct);
        if (!supplierExists)
            throw new KeyNotFoundException("Supplier tidak ditemukan.");

        var warehouseExists = await _context.Warehouses.AnyAsync(w => w.Id == request.TargetWarehouseId && w.IsActive, ct);
        if (!warehouseExists)
            throw new KeyNotFoundException("Gudang tujuan tidak ditemukan atau tidak aktif.");

        var productIds = request.Items.Select(i => i.ProductId).ToList();
        var validProductCount = await _context.Products.CountAsync(p => productIds.Contains(p.Id), ct);
        if (validProductCount != productIds.Count)
            throw new KeyNotFoundException("Satu atau lebih produk pada item PO tidak ditemukan.");

        var poNumber = $"PO-{DateTime.UtcNow:yyyyMMdd}-{Guid.NewGuid().ToString("N")[..6].ToUpper()}";

        var po = new PurchaseOrder
        {
            PoNumber = poNumber,
            SupplierId = request.SupplierId,
            TargetWarehouseId = request.TargetWarehouseId,
            TaxRate = request.TaxRate,
            Items = request.Items.Select(i => new PurchaseOrderItem
            {
                ProductId = i.ProductId,
                Quantity = i.Quantity,
                UnitCost = i.UnitCost
            }).ToList()
        };

        po.RecalculateTotals();

        if (request.SubmitImmediately)
            po.Submit();

        await _context.PurchaseOrders.AddAsync(po, ct);
        await _context.SaveChangesAsync(ct);

        return await GetPurchaseOrderByIdAsync(po.Id, ct);
    }

    public async Task<PurchaseOrderDetailDto> SubmitPurchaseOrderAsync(Guid id, CancellationToken ct = default)
    {
        var po = await _context.PurchaseOrders
            .Include(p => p.Items)
            .FirstOrDefaultAsync(p => p.Id == id, ct)
            ?? throw new KeyNotFoundException("Purchase Order tidak ditemukan.");

        po.Submit();
        await _context.SaveChangesAsync(ct);

        return await GetPurchaseOrderByIdAsync(po.Id, ct);
    }

    public async Task<PurchaseOrderDetailDto> ReceivePurchaseOrderAsync(Guid id, CancellationToken ct = default)
    {
        await using var transaction = await _context.Database.BeginTransactionAsync(ct);

        try
        {
            var po = await _context.PurchaseOrders
                .Include(p => p.Supplier)
                .Include(p => p.TargetWarehouse)
                .Include(p => p.Items)
                    .ThenInclude(i => i.Product)
                .FirstOrDefaultAsync(p => p.Id == id, ct)
                ?? throw new KeyNotFoundException("Purchase Order tidak ditemukan.");

            // Validasi transisi status (harus Submitted)
            po.MarkAsReceived();

            var productIds = po.Items.Select(i => i.ProductId).ToList();
            var existingStocks = await _context.WarehouseStocks
                .Where(s => s.WarehouseId == po.TargetWarehouseId && productIds.Contains(s.ProductId))
                .ToDictionaryAsync(s => s.ProductId, ct);

            var movements = new List<StockMovement>();

            foreach (var item in po.Items)
            {
                if (!existingStocks.TryGetValue(item.ProductId, out var stock))
                {
                    stock = new WarehouseStock
                    {
                        WarehouseId = po.TargetWarehouseId,
                        ProductId = item.ProductId,
                        Quantity = 0
                    };
                    stock.AddStock(item.Quantity);
                    await _context.WarehouseStocks.AddAsync(stock, ct);
                }
                else
                {
                    stock.AddStock(item.Quantity);
                }

                movements.Add(new StockMovement
                {
                    WarehouseId = po.TargetWarehouseId,
                    ProductId = item.ProductId,
                    Type = StockMovementType.Inbound,
                    QuantityChange = item.Quantity,
                    BalanceAfter = stock.Quantity,
                    ReferenceNumber = po.PoNumber,
                    Notes = $"Penerimaan barang dari {po.Supplier.Name} ({po.PoNumber})"
                });
            }

            await _context.StockMovements.AddRangeAsync(movements, ct);
            await _context.SaveChangesAsync(ct);
            await transaction.CommitAsync(ct);

            return MapToDetailDto(po);
        }
        catch (DbUpdateConcurrencyException)
        {
            await transaction.RollbackAsync(ct);
            throw new ConcurrencyConflictException(
                "Konflik konkurensi saat memproses penerimaan barang: Data stok berubah oleh transaksi lain secara bersamaan. Silakan muat ulang dan coba lagi.");
        }
        catch
        {
            await transaction.RollbackAsync(ct);
            throw;
        }
    }

    public async Task<PurchaseOrderDetailDto> CancelPurchaseOrderAsync(Guid id, CancellationToken ct = default)
    {
        var po = await _context.PurchaseOrders
            .FirstOrDefaultAsync(p => p.Id == id, ct)
            ?? throw new KeyNotFoundException("Purchase Order tidak ditemukan.");

        po.Cancel();
        await _context.SaveChangesAsync(ct);

        return await GetPurchaseOrderByIdAsync(po.Id, ct);
    }

    private static PurchaseOrderDetailDto MapToDetailDto(PurchaseOrder po)
    {
        var itemDtos = po.Items.Select(i => new PurchaseOrderItemDto(
            i.Id,
            i.ProductId,
            i.Product.Sku,
            i.Product.Name,
            i.Product.Unit,
            i.Quantity,
            i.UnitCost,
            i.Quantity * i.UnitCost)).ToList();

        return new PurchaseOrderDetailDto(
            po.Id,
            po.PoNumber,
            po.SupplierId,
            po.Supplier.Name,
            po.TargetWarehouseId,
            po.TargetWarehouse.Code,
            po.TargetWarehouse.Name,
            po.Status.ToString(),
            po.TaxRate,
            po.SubTotal,
            po.TaxAmount,
            po.GrandTotal,
            po.OrderDate,
            po.ReceivedAt,
            itemDtos);
    }
}
