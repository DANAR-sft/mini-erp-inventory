using MiniErp.Application.DTOs;

namespace MiniErp.Application.Interfaces;

public interface ILowStockAlertStore
{
    void UpdateSnapshot(IReadOnlyList<LowStockAlertDto> alerts, DateTime checkedAt);
    LowStockSnapshotDto GetSnapshot();
}
