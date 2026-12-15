using Microsoft.AspNetCore.Mvc;
using MiniErp.Application.DTOs;
using MiniErp.Application.Interfaces;

namespace MiniErp.API.Controllers;

[ApiController]
[Route("api/[controller]")]
public class InventoryController : ControllerBase
{
    private readonly IInventoryService _inventoryService;
    private readonly ILowStockAlertStore _alertStore;
    private readonly IStockReportExportService _exportService;

    public InventoryController(IInventoryService inventoryService,
        ILowStockAlertStore alertStore,
        IStockReportExportService exportService)
    {
        _inventoryService = inventoryService;
        _alertStore = alertStore;
        _exportService = exportService;
    }

    [HttpGet("stocks")]
    public async Task<ActionResult<PagedResult<WarehouseStockDto>>> GetStocks(
        [FromQuery] InventoryQueryDto query,
        CancellationToken ct)
    {
        var result = await _inventoryService.GetStocksAsync(query, ct);
        return Ok(result);
    }

    [HttpGet("movements")]
    public async Task<ActionResult<PagedResult<StockMovementDto>>> GetMovements(
        [FromQuery] StockMovementQueryDto query,
        CancellationToken ct)
    {
        var result = await _inventoryService.GetStockMovementsAsync(query, ct);
        return Ok(result);
    }

    [HttpPost("outbound")]
    public async Task<ActionResult<WarehouseStockDto>> RecordOutbound(
        [FromBody] OutboundStockRequest request,
        CancellationToken ct)
    {
        var updatedStock = await _inventoryService.RecordOutboundAsync(request, ct);
        return Ok(updatedStock);
    }

    [HttpPost("transfer")]
    public async Task<IActionResult> TransferStock(
        [FromBody] TransferStockRequest request,
        CancellationToken ct)
    {
        await _inventoryService.TransferStockAsync(request, ct);
        return Ok(new { message = "Transfer stok antar gudang berhasil diproses." });
    }

        [HttpGet("alerts")]
    public ActionResult<LowStockSnapshotDto> GetLowStockAlerts()
    {
        return Ok(_alertStore.GetSnapshot());
    }

    [HttpGet("movements/export/excel")]
    public async Task<IActionResult> ExportMovementsExcel(
        [FromQuery] StockExportFilterDto filter,
        CancellationToken ct)
    {
        var fileBytes = await _exportService.ExportMovementsToExcelAsync(filter, ct);
        var fileName = $"Stock-Movements-{DateTime.UtcNow:yyyyMMdd-HHmm}.xlsx";

        return File(
            fileBytes,
            "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
            fileName);
    }

    [HttpGet("movements/export/pdf")]
    public async Task<IActionResult> ExportMovementsPdf(
        [FromQuery] StockExportFilterDto filter,
        CancellationToken ct)
    {
        var fileBytes = await _exportService.ExportMovementsToPdfAsync(filter, ct);
        var fileName = $"Stock-Movements-{DateTime.UtcNow:yyyyMMdd-HHmm}.pdf";

        return File(fileBytes, "application/pdf", fileName);
    }
}
