using Microsoft.EntityFrameworkCore;
using MiniErp.Application.DTOs;
using MiniErp.Application.Services;
using MiniErp.Domain.Entities;
using MiniErp.Domain.Enums;
using MiniErp.Domain.Exceptions;
using MiniErp.UnitTests.Helpers;

namespace MiniErp.UnitTests.Application;

public class InventoryServiceTests
{
    [Fact]
    public async Task RecordOutboundAsync_WithSufficientStock_ShouldDeductStockAndCreateLedgerEntry()
    {
        // Arrange
        await using var context = TestDbContext.CreateInMemory();
        var warehouse = new Warehouse { Code = "WH-TEST", Name = "Gudang Uji" };
        var product = new Product { Sku = "SKU-001", Name = "Laptop Uji", MinimumStock = 5 };
        var stock = new WarehouseStock
        {
            WarehouseId = warehouse.Id,
            ProductId = product.Id,
            Quantity = 20
        };

        await context.Warehouses.AddAsync(warehouse);
        await context.Products.AddAsync(product);
        await context.WarehouseStocks.AddAsync(stock);
        await context.SaveChangesAsync();

        var service = new InventoryService(context);
        var request = new OutboundStockRequest(warehouse.Id, product.Id, 6, "DO-2026-001", "Pengiriman klien");

        // Act
        var result = await service.RecordOutboundAsync(request);

        // Assert
        Assert.Equal(14, result.Quantity);

        var movement = await context.StockMovements.SingleAsync();
        Assert.Equal(StockMovementType.Outbound, movement.Type);
        Assert.Equal(-6, movement.QuantityChange);
        Assert.Equal(14, movement.BalanceAfter);
        Assert.Equal("DO-2026-001", movement.ReferenceNumber);
    }

    [Fact]
    public async Task RecordOutboundAsync_WhenConcurrencyConflictOccurs_ShouldThrowConcurrencyConflictException()
    {
        // Arrange
        await using var context = TestDbContext.CreateInMemory();
        var warehouse = new Warehouse { Code = "WH-TEST", Name = "Gudang Uji" };
        var product = new Product { Sku = "SKU-001", Name = "Laptop Uji", MinimumStock = 5 };
        var stock = new WarehouseStock
        {
            WarehouseId = warehouse.Id,
            ProductId = product.Id,
            Quantity = 10
        };

        await context.Warehouses.AddAsync(warehouse);
        await context.Products.AddAsync(product);
        await context.WarehouseStocks.AddAsync(stock);
        await context.SaveChangesAsync();

        // Aktifkan simulasi bentrok xmin saat SaveChangesAsync dipanggil
        context.SimulateConcurrencyConflict = true;

        var service = new InventoryService(context);
        var request = new OutboundStockRequest(warehouse.Id, product.Id, 4, "DO-RACE-01", null);

        // Act & Assert
        var ex = await Assert.ThrowsAsync<ConcurrencyConflictException>(() =>
            service.RecordOutboundAsync(request));

        Assert.Contains("Konflik konkurensi", ex.Message);
    }
}
