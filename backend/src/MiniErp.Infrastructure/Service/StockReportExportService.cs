using ClosedXML.Excel;
using Microsoft.EntityFrameworkCore;
using MiniErp.Application.DTOs;
using MiniErp.Application.Interfaces;
using QuestPDF.Fluent;
using QuestPDF.Helpers;
using QuestPDF.Infrastructure;

namespace MiniErp.Infrastructure.Services;

public class StockReportExportService : IStockReportExportService
{
    private readonly IApplicationDbContext _context;

    public StockReportExportService(IApplicationDbContext context)
    {
        _context = context;
    }

    private async Task<List<StockMovementDto>> FetchFilteredMovementsAsync(StockExportFilterDto filter, CancellationToken ct)
    {
        var query = _context.StockMovements
            .AsNoTracking()
            .Include(m => m.Warehouse)
            .Include(m => m.Product)
            .AsQueryable();

        if (filter.WarehouseId.HasValue)
            query = query.Where(m => m.WarehouseId == filter.WarehouseId.Value);

        if (filter.ProductId.HasValue)
            query = query.Where(m => m.ProductId == filter.ProductId.Value);

        if (filter.StartDate.HasValue)
        {
            var startUtc = DateTime.SpecifyKind(filter.StartDate.Value.Date, DateTimeKind.Utc);
            query = query.Where(m => m.CreatedAt >= startUtc);
        }

        if (filter.EndDate.HasValue)
        {
            var endUtc = DateTime.SpecifyKind(filter.EndDate.Value.Date.AddDays(1), DateTimeKind.Utc);
            query = query.Where(m => m.CreatedAt < endUtc);
        }

        return await query
            .OrderByDescending(m => m.CreatedAt)
            .Take(1000)
            .Select(m => new StockMovementDto(
                m.Id,
                m.Warehouse.Code,
                m.Warehouse.Name,
                m.Product.Sku,
                m.Product.Name,
                m.Type.ToString(),
                m.QuantityChange,
                m.BalanceAfter,
                m.ReferenceNumber,
                m.Notes,
                m.CreatedAt))
            .ToListAsync(ct);
    }

    public async Task<byte[]> ExportMovementsToExcelAsync(StockExportFilterDto filter, CancellationToken ct = default)
    {
        var movements = await FetchFilteredMovementsAsync(filter, ct);

        using var workbook = new XLWorkbook();
        var ws = workbook.Worksheets.Add("Mutasi Stok");

        // Judul Laporan
        ws.Cell(1, 1).Value = "LAPORAN MUTASI STOK GUDANG (STOCK LEDGER)";
        ws.Cell(1, 1).Style.Font.Bold = true;
        ws.Cell(1, 1).Style.Font.FontSize = 14;

        ws.Cell(2, 1).Value = $"Dicetak pada: {DateTime.UtcNow:yyyy-MM-dd HH:mm} UTC | Total Baris: {movements.Count}";
        ws.Cell(2, 1).Style.Font.Italic = true;

        // Header Tabel
        var headers = new[]
        {
            "Waktu (UTC)", "Kode Gudang", "Nama Gudang", "SKU",
            "Nama Produk", "Tipe Mutasi", "Perubahan", "Saldo Akhir",
            "No. Referensi", "Catatan"
        };

        for (int col = 0; col < headers.Length; col++)
        {
            var cell = ws.Cell(4, col + 1);
            cell.Value = headers[col];
            cell.Style.Font.Bold = true;
            cell.Style.Fill.BackgroundColor = XLColor.FromHtml("#1E293B");
            cell.Style.Font.FontColor = XLColor.White;
            cell.Style.Alignment.Horizontal = XLAlignmentHorizontalValues.Center;
        }

        // Isi Data
        int row = 5;
        foreach (var item in movements)
        {
            ws.Cell(row, 1).Value = item.CreatedAt.ToString("yyyy-MM-dd HH:mm");
            ws.Cell(row, 2).Value = item.WarehouseCode;
            ws.Cell(row, 3).Value = item.WarehouseName;
            ws.Cell(row, 4).Value = item.Sku;
            ws.Cell(row, 5).Value = item.ProductName;
            ws.Cell(row, 6).Value = item.MovementType;

            var qtyCell = ws.Cell(row, 7);
            qtyCell.Value = item.QuantityChange;
            qtyCell.Style.NumberFormat.Format = "+#,##0;-#,##0;0";
            qtyCell.Style.Font.FontColor = item.QuantityChange >= 0
                ? XLColor.DarkGreen
                : XLColor.DarkRed;

            var balCell = ws.Cell(row, 8);
            balCell.Value = item.BalanceAfter;
            balCell.Style.NumberFormat.Format = "#,##0";

            ws.Cell(row, 9).Value = item.ReferenceNumber;
            ws.Cell(row, 10).Value = item.Notes ?? "-";
            row++;
        }

        // Set lebar kolom eksplisit agar aman di container Linux tanpa system fonts
        double[] columnWidths = { 18, 14, 24, 15, 30, 14, 13, 13, 20, 35 };
        for (int i = 0; i < columnWidths.Length; i++)
        {
            ws.Column(i + 1).Width = columnWidths[i];
        }

        using var stream = new MemoryStream();
        workbook.SaveAs(stream);
        return stream.ToArray();
    }

    public async Task<byte[]> ExportMovementsToPdfAsync(StockExportFilterDto filter, CancellationToken ct = default)
    {
        var movements = await FetchFilteredMovementsAsync(filter, ct);

        var pdfBytes = Document.Create(container =>
        {
            container.Page(page =>
            {
                page.Size(PageSizes.A4.Landscape());
                page.Margin(24);
                page.PageColor(Colors.White);
                page.DefaultTextStyle(x => x.FontSize(9).FontColor(Colors.Grey.Darken4));

                // Header Dokumen
                page.Header().PaddingBottom(10).Row(row =>
                {
                    row.RelativeItem().Column(col =>
                    {
                        col.Item().Text("LAPORAN MUTASI STOK GUDANG").Bold().FontSize(15).FontColor(Colors.Blue.Darken3);
                        col.Item().Text("Mini ERP Inventory & Procurement System").FontSize(9).FontColor(Colors.Grey.Darken1);
                    });

                    row.ConstantItem(180).AlignRight().Column(col =>
                    {
                        col.Item().Text($"Tanggal Cetak: {DateTime.UtcNow:dd MMM yyyy HH:mm} UTC").FontSize(8);
                        col.Item().Text($"Total Transaksi: {movements.Count}").Bold().FontSize(9);
                    });
                });

                // Tabel Mutasi
                page.Content().Table(table =>
                {
                    table.ColumnsDefinition(columns =>
                    {
                        columns.ConstantColumn(82);  // Waktu
                        columns.ConstantColumn(68);  // Gudang
                        columns.ConstantColumn(75);  // SKU
                        columns.RelativeColumn(2);   // Produk
                        columns.ConstantColumn(65);  // Tipe
                        columns.ConstantColumn(48);  // Qty
                        columns.ConstantColumn(52);  // Saldo
                        columns.RelativeColumn(1.3f);// Referensi
                    });

                    table.Header(header =>
                    {
                        string[] titles = { "Waktu (UTC)", "Gudang", "SKU", "Produk", "Tipe", "Qty", "Saldo", "Referensi" };
                        foreach (var title in titles)
                        {
                            header.Cell()
                                .Background(Colors.BlueGrey.Darken3)
                                .Padding(5)
                                .Text(title)
                                .Bold()
                                .FontColor(Colors.White)
                                .FontSize(8);
                        }
                    });

                    foreach (var item in movements)
                    {
                        var qtyColor = item.QuantityChange >= 0 ? Colors.Green.Darken2 : Colors.Red.Darken2;
                        var qtyPrefix = item.QuantityChange > 0 ? "+" : "";

                        table.Cell().BorderBottom(0.5f).BorderColor(Colors.Grey.Lighten2).Padding(4)
                            .Text(item.CreatedAt.ToString("yyyy-MM-dd HH:mm")).FontSize(8);
                        table.Cell().BorderBottom(0.5f).BorderColor(Colors.Grey.Lighten2).Padding(4)
                            .Text(item.WarehouseCode).FontSize(8);
                        table.Cell().BorderBottom(0.5f).BorderColor(Colors.Grey.Lighten2).Padding(4)
                            .Text(item.Sku).FontSize(8);
                        table.Cell().BorderBottom(0.5f).BorderColor(Colors.Grey.Lighten2).Padding(4)
                            .Text(item.ProductName).FontSize(8);
                        table.Cell().BorderBottom(0.5f).BorderColor(Colors.Grey.Lighten2).Padding(4)
                            .Text(item.MovementType).FontSize(8);
                        table.Cell().BorderBottom(0.5f).BorderColor(Colors.Grey.Lighten2).Padding(4).AlignRight()
                            .Text($"{qtyPrefix}{item.QuantityChange}").Bold().FontColor(qtyColor).FontSize(8);
                        table.Cell().BorderBottom(0.5f).BorderColor(Colors.Grey.Lighten2).Padding(4).AlignRight()
                            .Text(item.BalanceAfter.ToString()).FontSize(8);
                        table.Cell().BorderBottom(0.5f).BorderColor(Colors.Grey.Lighten2).Padding(4)
                            .Text(item.ReferenceNumber).FontSize(8);
                    }
                });

                // Footer Nomor Halaman
                page.Footer().AlignCenter().Text(x =>
                {
                    x.Span("Halaman ");
                    x.CurrentPageNumber();
                    x.Span(" dari ");
                    x.TotalPages();
                });
            });
        }).GeneratePdf();

        return pdfBytes;
    }
}
