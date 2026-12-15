using MiniErp.Application.DTOs;

namespace MiniErp.Application.Interfaces;

public interface IPurchaseOrderService
{
    Task<PagedResult<PurchaseOrderSummaryDto>> GetPurchaseOrdersAsync(PurchaseOrderQueryDto query, CancellationToken ct = default);
    Task<PurchaseOrderDetailDto> GetPurchaseOrderByIdAsync(Guid id, CancellationToken ct = default);
    Task<PurchaseOrderDetailDto> CreatePurchaseOrderAsync(CreatePurchaseOrderRequest request, CancellationToken ct = default);
    Task<PurchaseOrderDetailDto> SubmitPurchaseOrderAsync(Guid id, CancellationToken ct = default);
    Task<PurchaseOrderDetailDto> ReceivePurchaseOrderAsync(Guid id, CancellationToken ct = default);
    Task<PurchaseOrderDetailDto> CancelPurchaseOrderAsync(Guid id, CancellationToken ct = default);
}
