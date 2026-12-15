using MiniErp.Domain.Exceptions;

namespace MiniErp.Domain.Entities;

public class WarehouseStock
{
    public Guid Id { get; set; } = Guid.NewGuid();
    public Guid WarehouseId { get; set; }
    public Guid ProductId { get; set; }
    public int Quantity { get; set; }
    public DateTime UpdatedAt { get; set; } = DateTime.UtcNow;

    // Optimistic Concurrency Token (dipetakan ke kolom sistem 'xmin' PostgreSQL)
    public uint Version { get; set; }

    public Warehouse Warehouse { get; set; } = null!;
    public Product Product { get; set; } = null!;

    public void AddStock(int amount)
    {
        if (amount <= 0)
            throw new DomainException("Jumlah penambahan stok harus lebih dari 0.");

        Quantity += amount;
        UpdatedAt = DateTime.UtcNow;
    }

    public void DeductStock(int amount)
    {
        if (amount <= 0)
            throw new DomainException("Jumlah pengurangan stok harus lebih dari 0.");

        if (Quantity < amount)
            throw new DomainException($"Stok tidak mencukupi. Tersedia: {Quantity}, Diminta: {amount}.");

        Quantity -= amount;
        UpdatedAt = DateTime.UtcNow;
    }
}
