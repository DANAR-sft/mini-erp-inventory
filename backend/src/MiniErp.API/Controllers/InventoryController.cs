using Microsoft.AspNetCore.Mvc;
using MiniErp.Application.DTOs;
using MiniErp.Application.Interfaces;

namespace MiniErp.API.Controllers;

[ApiController]
[Route("api/[controller]")]
public class InventoryController : ControllerBase
{
    private readonly IInventoryService _inventoryService;

    public InventoryController(IInventoryService inventoryService)
    {
        _inventoryService = inventoryService;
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
}
