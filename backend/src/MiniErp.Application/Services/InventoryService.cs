using Microsoft.EntityFrameworkCore;
using MiniErp.Application.DTOs;
using MiniErp.Application.Interfaces;
using MiniErp.Domain.Entities;
using MiniErp.Domain.Enums;
using MiniErp.Domain.Exceptions;

namespace MiniErp.Application.Services;

public class InventoryService : IInventoryService
{
    private readonly IApplicationDbContext _context;

    public InventoryService(IApplicationDbContext context)
    {
        _context = context;
    }

    public async Task<PagedResult<WarehouseStockDto>> GetStocksAsync(InventoryQueryDto query, CancellationToken ct = default)
    {
        var page = Math.Max(1, query.Page);
        var pageSize = Math.Clamp(query.PageSize, 1, 100);

        var baseQuery = _context.WarehouseStocks
            .AsNoTracking()
            .Include(s => s.Warehouse)
            .Include(s => s.Product)
            .AsQueryable();

        if (query.WarehouseId.HasValue)
            baseQuery = baseQuery.Where(s => s.WarehouseId == query.WarehouseId.Value);

        if (query.LowStockOnly)
            baseQuery = baseQuery.Where(s => s.Quantity <= s.Product.MinimumStock);

        if (!string.IsNullOrWhiteSpace(query.Search))
        {
            var term = query.Search.Trim().ToLower();
            baseQuery = baseQuery.Where(s =>
                s.Product.Sku.ToLower().Contains(term) ||
                s.Product.Name.ToLower().Contains(term) ||
                s.Warehouse.Name.ToLower().Contains(term));
        }

        var totalCount = await baseQuery.CountAsync(ct);

        baseQuery = (query.SortBy.ToLower(), query.SortDesc) switch
        {
            ("productname", false) => baseQuery.OrderBy(s => s.Product.Name),
            ("productname", true) => baseQuery.OrderByDescending(s => s.Product.Name),
            ("warehouse", false) => baseQuery.OrderBy(s => s.Warehouse.Name),
            ("warehouse", true) => baseQuery.OrderByDescending(s => s.Warehouse.Name),
            ("quantity", false) => baseQuery.OrderBy(s => s.Quantity),
            ("quantity", true) => baseQuery.OrderByDescending(s => s.Quantity),
            (_, true) => baseQuery.OrderByDescending(s => s.Product.Sku),
            _ => baseQuery.OrderBy(s => s.Product.Sku)
        };

        var items = await baseQuery
            .Skip((page - 1) * pageSize)
            .Take(pageSize)
            .Select(s => new WarehouseStockDto(
                s.Id,
                s.WarehouseId,
                s.Warehouse.Code,
                s.Warehouse.Name,
                s.ProductId,
                s.Product.Sku,
                s.Product.Name,
                s.Product.Unit,
                s.Product.UnitPrice,
                s.Quantity,
                s.Product.MinimumStock,
                s.Quantity <= s.Product.MinimumStock,
                s.Version,
                s.UpdatedAt))
            .ToListAsync(ct);

        return new PagedResult<WarehouseStockDto>(items, totalCount, page, pageSize);
    }

    public async Task<PagedResult<StockMovementDto>> GetStockMovementsAsync(StockMovementQueryDto query, CancellationToken ct = default)
    {
        var page = Math.Max(1, query.Page);
        var pageSize = Math.Clamp(query.PageSize, 1, 100);

        var baseQuery = _context.StockMovements
            .AsNoTracking()
            .Include(m => m.Warehouse)
            .Include(m => m.Product)
            .AsQueryable();

        if (query.WarehouseId.HasValue)
            baseQuery = baseQuery.Where(m => m.WarehouseId == query.WarehouseId.Value);

        if (query.ProductId.HasValue)
            baseQuery = baseQuery.Where(m => m.ProductId == query.ProductId.Value);

        var totalCount = await baseQuery.CountAsync(ct);

        var items = await baseQuery
            .OrderByDescending(m => m.CreatedAt)
            .Skip((page - 1) * pageSize)
            .Take(pageSize)
            .Select(m => new StockMovementDto(
                m.Id,
                m.Warehouse.Code,
                m.Warehouse.Name,
                m.Product.Sku,
                m.Product.Name,
                m.Type.ToString(),
                m.QuantityChange,
                m.BalanceAfter,
                m.ReferenceNumber,
                m.Notes,
                m.CreatedAt))
            .ToListAsync(ct);

        return new PagedResult<StockMovementDto>(items, totalCount, page, pageSize);
    }

    public async Task<WarehouseStockDto> RecordOutboundAsync(OutboundStockRequest request, CancellationToken ct = default)
    {
        if (string.IsNullOrWhiteSpace(request.ReferenceNumber))
            throw new DomainException("Nomor referensi pengiriman (DO/SO) wajib diisi.");

        await using var transaction = await _context.Database.BeginTransactionAsync(ct);

        try
        {
            var stock = await _context.WarehouseStocks
                .Include(s => s.Warehouse)
                .Include(s => s.Product)
                .FirstOrDefaultAsync(s =>
                    s.WarehouseId == request.WarehouseId &&
                    s.ProductId == request.ProductId, ct)
                ?? throw new KeyNotFoundException("Data stok produk pada gudang tersebut tidak ditemukan.");


            // Validasi domain & mutasi (melempar DomainException jika stok kurang)
            stock.DeductStock(request.Quantity);

            var movement = new StockMovement
            {
                WarehouseId = request.WarehouseId,
                ProductId = request.ProductId,
                Type = StockMovementType.Outbound,
                QuantityChange = -request.Quantity,
                BalanceAfter = stock.Quantity,
                ReferenceNumber = request.ReferenceNumber.Trim(),
                Notes = request.Notes
            };

            await _context.StockMovements.AddAsync(movement, ct);
            await _context.SaveChangesAsync(ct);
            await transaction.CommitAsync(ct);

            return new WarehouseStockDto(
                stock.Id,
                stock.WarehouseId,
                stock.Warehouse.Code,
                stock.Warehouse.Name,
                stock.ProductId,
                stock.Product.Sku,
                stock.Product.Name,
                stock.Product.Unit,
                stock.Product.UnitPrice,
                stock.Quantity,
                stock.Product.MinimumStock,
                stock.Quantity <= stock.Product.MinimumStock,
                stock.Version,
                stock.UpdatedAt);
        }
        catch (DbUpdateConcurrencyException)
        {
            await transaction.RollbackAsync(ct);
            throw new ConcurrencyConflictException(
                "Konflik konkurensi: Stok barang ini baru saja diubah oleh transaksi lain secara bersamaan. Silakan muat ulang stok terbaru dan coba lagi.");
        }
        catch
        {
            await transaction.RollbackAsync(ct);
            throw;
        }
    }

    public async Task TransferStockAsync(TransferStockRequest request, CancellationToken ct = default)
    {
        if (request.SourceWarehouseId == request.DestinationWarehouseId)
            throw new DomainException("Gudang asal dan gudang tujuan tidak boleh sama.");

        if (string.IsNullOrWhiteSpace(request.ReferenceNumber))
            throw new DomainException("Nomor referensi transfer wajib diisi.");

        await using var transaction = await _context.Database.BeginTransactionAsync(ct);

        try
        {
            var sourceStock = await _context.WarehouseStocks
                .FirstOrDefaultAsync(s =>
                    s.WarehouseId == request.SourceWarehouseId &&
                    s.ProductId == request.ProductId, ct)
                ?? throw new KeyNotFoundException("Stok produk tidak ditemukan di gudang asal.");

            var destWarehouseExists = await _context.Warehouses
                .AnyAsync(w => w.Id == request.DestinationWarehouseId && w.IsActive, ct);

            if (!destWarehouseExists)
                throw new KeyNotFoundException("Gudang tujuan tidak ditemukan atau tidak aktif.");

            // 1. Kurangi stok di gudang asal
            sourceStock.DeductStock(request.Quantity);

            // 2. Tambah stok di gudang tujuan (buat record baru jika produk belum pernah ada di gudang tujuan)
            var destStock = await _context.WarehouseStocks
                .FirstOrDefaultAsync(s =>
                    s.WarehouseId == request.DestinationWarehouseId &&
                    s.ProductId == request.ProductId, ct);

            if (destStock is null)
            {
                destStock = new WarehouseStock
                {
                    WarehouseId = request.DestinationWarehouseId,
                    ProductId = request.ProductId,
                    Quantity = 0
                };
                destStock.AddStock(request.Quantity);
                await _context.WarehouseStocks.AddAsync(destStock, ct);
            }
            else
            {
                destStock.AddStock(request.Quantity);
            }

            // 3. Catat dua mutasi berpasangan (TransferOut & TransferIn)
            var refNum = request.ReferenceNumber.Trim();
            var movements = new List<StockMovement>
            {
                new()
                {
                    WarehouseId = request.SourceWarehouseId,
                    ProductId = request.ProductId,
                    Type = StockMovementType.TransferOut,
                    QuantityChange = -request.Quantity,
                    BalanceAfter = sourceStock.Quantity,
                    ReferenceNumber = refNum,
                    Notes = request.Notes ?? "Transfer keluar antar gudang"
                },
                new()
                {
                    WarehouseId = request.DestinationWarehouseId,
                    ProductId = request.ProductId,
                    Type = StockMovementType.TransferIn,
                    QuantityChange = request.Quantity,
                    BalanceAfter = destStock.Quantity,
                    ReferenceNumber = refNum,
                    Notes = request.Notes ?? "Transfer masuk antar gudang"
                }
            };

            await _context.StockMovements.AddRangeAsync(movements, ct);
            await _context.SaveChangesAsync(ct);
            await transaction.CommitAsync(ct);
        }
        catch (DbUpdateConcurrencyException)
        {
            await transaction.RollbackAsync(ct);
            throw new ConcurrencyConflictException(
                "Konflik konkurensi saat transfer stok: Data stok berubah oleh transaksi lain. Transaksi dibatalkan secara aman.");
        }
        catch
        {
            await transaction.RollbackAsync(ct);
            throw;
        }
    }
}
