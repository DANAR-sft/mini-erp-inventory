using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.DependencyInjection;
using Microsoft.Extensions.Hosting;
using Microsoft.Extensions.Logging;
using MiniErp.Application.DTOs;
using MiniErp.Application.Interfaces;

namespace MiniErp.Infrastructure.BackgroundJobs;

public class LowStockMonitorWorker : BackgroundService
{
    private readonly IServiceScopeFactory _scopeFactory;
    private readonly ILowStockAlertStore _alertStore;
    private readonly ILogger<LowStockMonitorWorker> _logger;
    private readonly TimeSpan _checkInterval = TimeSpan.FromMinutes(1);

    public LowStockMonitorWorker(
        IServiceScopeFactory scopeFactory,
        ILowStockAlertStore alertStore,
        ILogger<LowStockMonitorWorker> logger)
    {
        _scopeFactory = scopeFactory;
        _alertStore = alertStore;
        _logger = logger;
    }

    protected override async Task ExecuteAsync(CancellationToken stoppingToken)
    {
        _logger.LogInformation("LowStockMonitorWorker dimulai. Interval pengecekan: {Interval}.", _checkInterval);

        // Jalankan pengecekan pertama langsung saat startup
        await CheckLowStocksAsync(stoppingToken);

        using var timer = new PeriodicTimer(_checkInterval);
        while (!stoppingToken.IsCancellationRequested && await timer.WaitForNextTickAsync(stoppingToken))
        {
            await CheckLowStocksAsync(stoppingToken);
        }
    }

    private async Task CheckLowStocksAsync(CancellationToken ct)
    {
        try
        {
            using var scope = _scopeFactory.CreateScope();
            var context = scope.ServiceProvider.GetRequiredService<IApplicationDbContext>();

            var lowStocks = await context.WarehouseStocks
                .AsNoTracking()
                .Include(s => s.Warehouse)
                .Include(s => s.Product)
                .Where(s => s.Warehouse.IsActive && s.Quantity <= s.Product.MinimumStock)
                .OrderBy(s => s.Quantity - s.Product.MinimumStock)
                .Select(s => new LowStockAlertDto(
                    s.Id,
                    s.Warehouse.Code,
                    s.Warehouse.Name,
                    s.Product.Sku,
                    s.Product.Name,
                    s.Product.Unit,
                    s.Quantity,
                    s.Product.MinimumStock,
                    s.Product.MinimumStock - s.Quantity))
                .ToListAsync(ct);

            var now = DateTime.UtcNow;
            _alertStore.UpdateSnapshot(lowStocks, now);

            if (lowStocks.Count > 0)
            {
                _logger.LogWarning(
                    "[LOW STOCK ALERT] Ditemukan {Count} item stok kritis pada {Time} UTC.",
                    lowStocks.Count,
                    now.ToString("yyyy-MM-dd HH:mm:ss"));
            }
        }
        catch (OperationCanceledException)
        {
            // Normal saat aplikasi shutdown
        }
        catch (Exception ex)
        {
            _logger.LogError(ex, "Gagal menjalankan pemindaian stok minimum.");
        }
    }
}
