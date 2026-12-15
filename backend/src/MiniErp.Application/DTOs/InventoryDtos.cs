namespace MiniErp.Application.DTOs;

public record InventoryQueryDto(
    int Page = 1,
    int PageSize = 10,
    string? Search = null,
    Guid? WarehouseId = null,
    bool LowStockOnly = false,
    string SortBy = "sku",
    bool SortDesc = false);

public record WarehouseStockDto(
    Guid Id,
    Guid WarehouseId,
    string WarehouseCode,
    string WarehouseName,
    Guid ProductId,
    string Sku,
    string ProductName,
    string Unit,
    decimal UnitPrice,
    int Quantity,
    int MinimumStock,
    bool IsLowStock,
    uint Version,
    DateTime UpdatedAt);

public record OutboundStockRequest(
    Guid WarehouseId,
    Guid ProductId,
    int Quantity,
    string ReferenceNumber,
    string? Notes);

public record TransferStockRequest(
    Guid SourceWarehouseId,
    Guid DestinationWarehouseId,
    Guid ProductId,
    int Quantity,
    string ReferenceNumber,
    string? Notes);

public record StockMovementQueryDto(
    int Page = 1,
    int PageSize = 15,
    Guid? WarehouseId = null,
    Guid? ProductId = null);

public record StockMovementDto(
    Guid Id,
    string WarehouseCode,
    string WarehouseName,
    string Sku,
    string ProductName,
    string MovementType,
    int QuantityChange,
    int BalanceAfter,
    string ReferenceNumber,
    string? Notes,
    DateTime CreatedAt);
