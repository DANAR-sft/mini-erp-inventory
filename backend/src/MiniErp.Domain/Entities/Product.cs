namespace MiniErp.Domain.Entities;

public class Product
{
    public Guid Id { get; set; } = Guid.NewGuid();
    public string Sku { get; set; } = string.Empty; // Contoh: SKU-LAP-001
    public string Name { get; set; } = string.Empty;
    public string? Description { get; set; }
    public string Unit { get; set; } = "PCS"; // PCS, BOX, UNIT
    public decimal UnitPrice { get; set; }
    public int MinimumStock { get; set; } // Batas trigger alert Background Worker
    public DateTime CreatedAt { get; set; } = DateTime.UtcNow;

    public ICollection<WarehouseStock> Stocks { get; set; } = new List<WarehouseStock>();
}
