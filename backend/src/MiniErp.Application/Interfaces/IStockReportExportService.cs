using MiniErp.Application.DTOs;

namespace MiniErp.Application.Interfaces;

public interface IStockReportExportService
{
    Task<byte[]> ExportMovementsToExcelAsync(StockExportFilterDto filter, CancellationToken ct = default);
    Task<byte[]> ExportMovementsToPdfAsync(StockExportFilterDto filter, CancellationToken ct = default);
}
