using MiniErp.Domain.Enums;

namespace MiniErp.Application.DTOs;

public record PurchaseOrderQueryDto(
    int Page = 1,
    int PageSize = 10,
    PurchaseOrderStatus? Status = null,
    Guid? SupplierId = null,
    string? Search = null);

public record CreatePurchaseOrderItemRequest(
    Guid ProductId,
    int Quantity,
    decimal UnitCost);

public record CreatePurchaseOrderRequest(
    Guid SupplierId,
    Guid TargetWarehouseId,
    decimal TaxRate = 0.11m,
    bool SubmitImmediately = false,
    List<CreatePurchaseOrderItemRequest> Items = null!);

public record PurchaseOrderItemDto(
    Guid Id,
    Guid ProductId,
    string Sku,
    string ProductName,
    string Unit,
    int Quantity,
    decimal UnitCost,
    decimal LineTotal);

public record PurchaseOrderSummaryDto(
    Guid Id,
    string PoNumber,
    string SupplierName,
    string TargetWarehouseCode,
    string TargetWarehouseName,
    string Status,
    int ItemCount,
    decimal SubTotal,
    decimal TaxAmount,
    decimal GrandTotal,
    DateTime OrderDate,
    DateTime? ReceivedAt);

public record PurchaseOrderDetailDto(
    Guid Id,
    string PoNumber,
    Guid SupplierId,
    string SupplierName,
    Guid TargetWarehouseId,
    string TargetWarehouseCode,
    string TargetWarehouseName,
    string Status,
    decimal TaxRate,
    decimal SubTotal,
    decimal TaxAmount,
    decimal GrandTotal,
    DateTime OrderDate,
    DateTime? ReceivedAt,
    IReadOnlyList<PurchaseOrderItemDto> Items);
