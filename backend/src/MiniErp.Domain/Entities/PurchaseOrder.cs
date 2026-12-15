using MiniErp.Domain.Enums;

namespace MiniErp.Domain.Entities;

public class PurchaseOrder
{
    public Guid Id { get; set; } = Guid.NewGuid();
    public string PoNumber { get; set; } = string.Empty; // Contoh: PO-202612-0001
    public Guid SupplierId { get; set; }
    public Guid TargetWarehouseId { get; set; }
    public PurchaseOrderStatus Status { get; set; } = PurchaseOrderStatus.Draft;
    public decimal TaxRate { get; set; } = 0.11m; // PPN 11%
    public decimal SubTotal { get; set; }
    public decimal TaxAmount { get; set; }
    public decimal GrandTotal { get; set; }
    public DateTime OrderDate { get; set; } = DateTime.UtcNow;
    public DateTime? ReceivedAt { get; set; }

    public Supplier Supplier { get; set; } = null!;
    public Warehouse TargetWarehouse { get; set; } = null!;
    public ICollection<PurchaseOrderItem> Items { get; set; } = new List<PurchaseOrderItem>();

    public void RecalculateTotals()
    {
        SubTotal = Items.Sum(i => i.Quantity * i.UnitCost);
        TaxAmount = Math.Round(SubTotal * TaxRate, 2);
        GrandTotal = SubTotal + TaxAmount;
    }
}

public class PurchaseOrderItem
{
    public Guid Id { get; set; } = Guid.NewGuid();
    public Guid PurchaseOrderId { get; set; }
    public Guid ProductId { get; set; }
    public int Quantity { get; set; }
    public decimal UnitCost { get; set; }

    public PurchaseOrder PurchaseOrder { get; set; } = null!;
    public Product Product { get; set; } = null!;
}
