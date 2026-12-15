using Microsoft.AspNetCore.Mvc;
using MiniErp.Application.DTOs;
using MiniErp.Application.Interfaces;

namespace MiniErp.API.Controllers;

[ApiController]
[Route("api/purchase-orders")]
public class PurchaseOrdersController : ControllerBase
{
    private readonly IPurchaseOrderService _poService;

    public PurchaseOrdersController(IPurchaseOrderService poService)
    {
        _poService = poService;
    }

    [HttpGet]
    public async Task<ActionResult<PagedResult<PurchaseOrderSummaryDto>>> GetPurchaseOrders(
        [FromQuery] PurchaseOrderQueryDto query,
        CancellationToken ct)
    {
        var result = await _poService.GetPurchaseOrdersAsync(query, ct);
        return Ok(result);
    }

    [HttpGet("{id:guid}")]
    public async Task<ActionResult<PurchaseOrderDetailDto>> GetPurchaseOrderById(Guid id, CancellationToken ct)
    {
        var result = await _poService.GetPurchaseOrderByIdAsync(id, ct);
        return Ok(result);
    }

    [HttpPost]
    public async Task<ActionResult<PurchaseOrderDetailDto>> CreatePurchaseOrder(
        [FromBody] CreatePurchaseOrderRequest request,
        CancellationToken ct)
    {
        var created = await _poService.CreatePurchaseOrderAsync(request, ct);
        return CreatedAtAction(nameof(GetPurchaseOrderById), new { id = created.Id }, created);
    }

    [HttpPost("{id:guid}/submit")]
    public async Task<ActionResult<PurchaseOrderDetailDto>> SubmitPurchaseOrder(Guid id, CancellationToken ct)
    {
        var updated = await _poService.SubmitPurchaseOrderAsync(id, ct);
        return Ok(updated);
    }

    [HttpPost("{id:guid}/receive")]
    public async Task<ActionResult<PurchaseOrderDetailDto>> ReceivePurchaseOrder(Guid id, CancellationToken ct)
    {
        var received = await _poService.ReceivePurchaseOrderAsync(id, ct);
        return Ok(received);
    }

    [HttpPost("{id:guid}/cancel")]
    public async Task<ActionResult<PurchaseOrderDetailDto>> CancelPurchaseOrder(Guid id, CancellationToken ct)
    {
        var cancelled = await _poService.CancelPurchaseOrderAsync(id, ct);
        return Ok(cancelled);
    }
}
