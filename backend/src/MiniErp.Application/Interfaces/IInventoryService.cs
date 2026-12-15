using MiniErp.Application.DTOs;

namespace MiniErp.Application.Interfaces;

public interface IInventoryService
{
    Task<PagedResult<WarehouseStockDto>> GetStocksAsync(InventoryQueryDto query, CancellationToken ct = default);
    Task<PagedResult<StockMovementDto>> GetStockMovementsAsync(StockMovementQueryDto query, CancellationToken ct = default);
    Task<WarehouseStockDto> RecordOutboundAsync(OutboundStockRequest request, CancellationToken ct = default);
    Task TransferStockAsync(TransferStockRequest request, CancellationToken ct = default);
}
