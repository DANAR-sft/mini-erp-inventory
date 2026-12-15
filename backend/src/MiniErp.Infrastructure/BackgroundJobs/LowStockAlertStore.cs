using MiniErp.Application.DTOs;
using MiniErp.Application.Interfaces;

namespace MiniErp.Infrastructure.BackgroundJobs;

public class LowStockAlertStore : ILowStockAlertStore
{
    private readonly object _lock = new();
    private LowStockSnapshotDto _snapshot = new(null, 0, Array.Empty<LowStockAlertDto>());

    public void UpdateSnapshot(IReadOnlyList<LowStockAlertDto> alerts, DateTime checkedAt)
    {
        lock (_lock)
        {
            _snapshot = new LowStockSnapshotDto(checkedAt, alerts.Count, alerts);
        }
    }

    public LowStockSnapshotDto GetSnapshot()
    {
        lock (_lock)
        {
            return _snapshot;
        }
    }
}
