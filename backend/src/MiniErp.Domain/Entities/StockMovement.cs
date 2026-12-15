using MiniErp.Domain.Enums;

namespace MiniErp.Domain.Entities;

public class StockMovement
{
    public Guid Id { get; set; } = Guid.NewGuid();
    public Guid WarehouseId { get; set; }
    public Guid ProductId { get; set; }
    public StockMovementType Type { get; set; }
    public int QuantityChange { get; set; } // Positif (+10) atau Negatif (-5)
    public int BalanceAfter { get; set; }   // Saldo akhir setelah transaksi
    public string ReferenceNumber { get; set; } = string.Empty; // Nomor PO atau DO
    public string? Notes { get; set; }
    public DateTime CreatedAt { get; set; } = DateTime.UtcNow;

    public Warehouse Warehouse { get; set; } = null!;
    public Product Product { get; set; } = null!;
}
