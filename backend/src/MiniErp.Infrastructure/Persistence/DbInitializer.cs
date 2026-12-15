using Microsoft.EntityFrameworkCore;
using MiniErp.Domain.Entities;
using MiniErp.Domain.Enums;

namespace MiniErp.Infrastructure.Persistence;

public static class DbInitializer
{
    public static async Task SeedAsync(AppDbContext context)
    {
        // Pastikan database sudah siap dan cek apakah data master sudah ada (Idempotent check)
        if (await context.Warehouses.AnyAsync())
            return;

        // 1. Seed Warehouses (Multi-Lokasi)
        var whJakarta = new Warehouse
        {
            Code = "WH-JKT-01",
            Name = "Gudang Utama Jakarta",
            Location = "Kawasan Industri Pulogadung, Jakarta Timur",
            IsActive = true
        };

        var whSurabaya = new Warehouse
        {
            Code = "WH-SBY-01",
            Name = "Gudang Cabang Surabaya",
            Location = "Rungkut Industri, Surabaya",
            IsActive = true
        };

        var whBandung = new Warehouse
        {
            Code = "WH-BDG-01",
            Name = "Gudang Cabang Bandung",
            Location = "Jl. Soekarno-Hatta, Bandung",
            IsActive = true
        };

        await context.Warehouses.AddRangeAsync(whJakarta, whSurabaya, whBandung);

        // 2. Seed Suppliers (Vendor B2B)
        var suppliers = new List<Supplier>
        {
            new()
            {
                Name = "PT Nusantara Komputindo",
                ContactEmail = "b2b@nusantarakomputindo.co.id",
                Phone = "021-5550192",
                Address = "Mangga Dua Square Blok A, Jakarta Utara"
            },
            new()
            {
                Name = "CV Mitra Perangkat Jaringan",
                ContactEmail = "sales@mitrajaringan.id",
                Phone = "031-8432110",
                Address = "Jl. Ahmad Yani No. 88, Surabaya"
            },
            new()
            {
                Name = "PT Sentosa Elektronik Perkasa",
                ContactEmail = "procurement@sentosaperkasa.co.id",
                Phone = "022-7319044",
                Address = "Jl. Asia Afrika No. 112, Bandung"
            }
        };

        await context.Suppliers.AddRangeAsync(suppliers);

        // 3. Seed Products (Katalog Barang)
        var prodLaptop = new Product
        {
            Sku = "SKU-LPT-001",
            Name = "Laptop Enterprise ThinkPad T14",
            Description = "Core i7, 16GB RAM, 512GB NVMe SSD",
            Unit = "UNIT",
            UnitPrice = 16500000m,
            MinimumStock = 10
        };

        var prodMonitor = new Product
        {
            Sku = "SKU-MON-002",
            Name = "Monitor IPS 24 Inch Full HD",
            Description = "75Hz, HDMI & DisplayPort, Ergonomic Stand",
            Unit = "UNIT",
            UnitPrice = 2150000m,
            MinimumStock = 15
        };

        var prodRouter = new Product
        {
            Sku = "SKU-NET-003",
            Name = "Enterprise Gigabit Router 8-Port",
            Description = "Dual-WAN Load Balancing Rackmount",
            Unit = "UNIT",
            UnitPrice = 3400000m,
            MinimumStock = 8
        };

        var prodCable = new Product
        {
            Sku = "SKU-CBL-004",
            Name = "Kabel LAN Cat6 UTP (305m)",
            Description = "Pure Copper 23 AWG Indoor Box",
            Unit = "BOX",
            UnitPrice = 1450000m,
            MinimumStock = 20
        };

        var prodScanner = new Product
        {
            Sku = "SKU-SCN-005",
            Name = "Barcode Scanner Wireless 2D",
            Description = "USB Dongle + Charging Cradle untuk Gudang",
            Unit = "PCS",
            UnitPrice = 950000m,
            MinimumStock = 12
        };

        await context.Products.AddRangeAsync(prodLaptop, prodMonitor, prodRouter, prodCable, prodScanner);

        // 4. Seed WarehouseStocks (Termasuk beberapa item di bawah MinimumStock untuk simulasi alert)
        var initialStocks = new List<WarehouseStock>
        {
            // Stok Gudang Jakarta
            new() { WarehouseId = whJakarta.Id, ProductId = prodLaptop.Id, Quantity = 25 },
            new() { WarehouseId = whJakarta.Id, ProductId = prodMonitor.Id, Quantity = 40 },
            new() { WarehouseId = whJakarta.Id, ProductId = prodRouter.Id, Quantity = 5 },  // Kritis (< 8)
            new() { WarehouseId = whJakarta.Id, ProductId = prodCable.Id, Quantity = 30 },

            // Stok Gudang Surabaya
            new() { WarehouseId = whSurabaya.Id, ProductId = prodLaptop.Id, Quantity = 7 }, // Kritis (< 10)
            new() { WarehouseId = whSurabaya.Id, ProductId = prodMonitor.Id, Quantity = 18 },
            new() { WarehouseId = whSurabaya.Id, ProductId = prodScanner.Id, Quantity = 15 },

            // Stok Gudang Bandung
            new() { WarehouseId = whBandung.Id, ProductId = prodRouter.Id, Quantity = 12 },
            new() { WarehouseId = whBandung.Id, ProductId = prodCable.Id, Quantity = 9 },   // Kritis (< 20)
            new() { WarehouseId = whBandung.Id, ProductId = prodScanner.Id, Quantity = 4 }  // Kritis (< 12)
        };

        await context.WarehouseStocks.AddRangeAsync(initialStocks);

        // 5. Catat Saldo Awal ke StockMovements agar Ledger Mutasi Konsisten
        var initialMovements = initialStocks.Select(stock => new StockMovement
        {
            WarehouseId = stock.WarehouseId,
            ProductId = stock.ProductId,
            Type = StockMovementType.Inbound,
            QuantityChange = stock.Quantity,
            BalanceAfter = stock.Quantity,
            ReferenceNumber = "INIT-SEED-2026",
            Notes = "Inisialisasi saldo awal sistem"
        }).ToList();

        await context.StockMovements.AddRangeAsync(initialMovements);

        await context.SaveChangesAsync();
    }
}
