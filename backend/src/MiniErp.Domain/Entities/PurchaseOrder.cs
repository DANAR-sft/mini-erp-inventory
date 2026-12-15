using MiniErp.Domain.Enums;
using MiniErp.Domain.Exceptions;

namespace MiniErp.Domain.Entities;

public class PurchaseOrder
{
    public Guid Id { get; set; } = Guid.NewGuid();
    public string PoNumber { get; set; } = string.Empty;
    public Guid SupplierId { get; set; }
    public Guid TargetWarehouseId { get; set; }
    public PurchaseOrderStatus Status { get; set; } = PurchaseOrderStatus.Draft;
    public decimal TaxRate { get; set; } = 0.11m;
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

    public void Submit()
    {
        if (Status != PurchaseOrderStatus.Draft)
            throw new DomainException($"Hanya PO berstatus Draft yang dapat di-submit. Status saat ini: {Status}.");

        if (!Items.Any())
            throw new DomainException("Purchase Order harus memiliki minimal 1 item barang.");

        Status = PurchaseOrderStatus.Submitted;
    }

    public void MarkAsReceived()
    {
        if (Status != PurchaseOrderStatus.Submitted)
            throw new DomainException($"Hanya PO berstatus Submitted yang dapat diterima (Receive). Status saat ini: {Status}.");

        Status = PurchaseOrderStatus.Received;
        ReceivedAt = DateTime.UtcNow;
    }

    public void Cancel()
    {
        if (Status == PurchaseOrderStatus.Received)
            throw new DomainException("Purchase Order yang sudah diterima (Received) tidak dapat dibatalkan.");

        if (Status == PurchaseOrderStatus.Cancelled)
            throw new DomainException("Purchase Order ini sudah berstatus Cancelled.");

        Status = PurchaseOrderStatus.Cancelled;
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
