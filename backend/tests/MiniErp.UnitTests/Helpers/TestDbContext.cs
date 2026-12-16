using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Diagnostics;
using MiniErp.Application.Interfaces;
using MiniErp.Domain.Entities;

namespace MiniErp.UnitTests.Helpers;

public class TestDbContext : DbContext, IApplicationDbContext
{
    public bool SimulateConcurrencyConflict { get; set; }

    public TestDbContext(DbContextOptions<TestDbContext> options) : base(options) { }

    public DbSet<Warehouse> Warehouses => Set<Warehouse>();
    public DbSet<Product> Products => Set<Product>();
    public DbSet<WarehouseStock> WarehouseStocks => Set<WarehouseStock>();
    public DbSet<StockMovement> StockMovements => Set<StockMovement>();
    public DbSet<Supplier> Suppliers => Set<Supplier>();
    public DbSet<PurchaseOrder> PurchaseOrders => Set<PurchaseOrder>();
    public DbSet<PurchaseOrderItem> PurchaseOrderItems => Set<PurchaseOrderItem>();

    public override Task<int> SaveChangesAsync(CancellationToken cancellationToken = default)
    {
        if (SimulateConcurrencyConflict)
        {
            throw new DbUpdateConcurrencyException("Simulasi bentrok transaksi paralel (xmin mismatch).");
        }

        return base.SaveChangesAsync(cancellationToken);
    }

    public static TestDbContext CreateInMemory()
    {
        var options = new DbContextOptionsBuilder<TestDbContext>()
            .UseInMemoryDatabase(databaseName: Guid.NewGuid().ToString())
            .ConfigureWarnings(w => w.Ignore(InMemoryEventId.TransactionIgnoredWarning))
            .Options;

        return new TestDbContext(options);
    }
}
