using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using MiniErp.Application.Interfaces;

namespace MiniErp.API.Controllers;

[ApiController]
[Route("api/master-data")]
public class MasterDataController : ControllerBase
{
    private readonly IApplicationDbContext _context;

    public MasterDataController(IApplicationDbContext context)
    {
        _context = context;
    }

    [HttpGet("warehouses")]
    public async Task<IActionResult> GetWarehouses(CancellationToken ct)
    {
        var data = await _context.Warehouses
            .AsNoTracking()
            .Where(w => w.IsActive)
            .OrderBy(w => w.Code)
            .Select(w => new { w.Id, w.Code, w.Name, w.Location })
            .ToListAsync(ct);

        return Ok(data);
    }

    [HttpGet("products")]
    public async Task<IActionResult> GetProducts(CancellationToken ct)
    {
        var data = await _context.Products
            .AsNoTracking()
            .OrderBy(p => p.Sku)
            .Select(p => new { p.Id, p.Sku, p.Name, p.Unit, p.UnitPrice, p.MinimumStock })
            .ToListAsync(ct);

        return Ok(data);
    }

    [HttpGet("suppliers")]
    public async Task<IActionResult> GetSuppliers(CancellationToken ct)
    {
        var data = await _context.Suppliers
            .AsNoTracking()
            .OrderBy(s => s.Name)
            .Select(s => new { s.Id, s.Name, s.ContactEmail, s.Phone })
            .ToListAsync(ct);

        return Ok(data);
    }
}
