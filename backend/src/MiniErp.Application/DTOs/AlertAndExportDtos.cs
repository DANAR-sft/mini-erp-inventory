namespace MiniErp.Application.DTOs;

public record LowStockAlertDto(
    Guid WarehouseStockId,
    string WarehouseCode,
    string WarehouseName,
    string Sku,
    string ProductName,
    string Unit,
    int CurrentQuantity,
    int MinimumStock,
    int Deficit);

public record LowStockSnapshotDto(
    DateTime? LastCheckedAt,
    int TotalAlerts,
    IReadOnlyList<LowStockAlertDto> Alerts);

public record StockExportFilterDto(
    Guid? WarehouseId = null,
    Guid? ProductId = null,
    DateTime? StartDate = null,
    DateTime? EndDate = null);
