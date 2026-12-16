import { useMemo, useState } from 'react';
import {
  columnVisibilityFeature,
  createColumnHelper,
  flexRender,
  rowPaginationFeature,
  rowSortingFeature,
  tableFeatures,
  type PaginationState,
  type SortingState,
  useTable,
} from '@tanstack/react-table';
import {
  ArrowDown,
  ArrowUp,
  ArrowUpDown,
  ChevronLeft,
  ChevronRight,
  Download,
  RefreshCw,
  Search,
  ShieldCheck,
} from 'lucide-react';
import { extractApiErrorMessage } from '../../api/axiosClient';
import { inventoryApi } from '../../api/inventoryApi';
import { useDebounce } from '../../hooks/useDebounce';
import { useWarehouses, useWarehouseStocks } from '../../hooks/useInventory';
import type { WarehouseStock } from '../../types/erp';

const features = tableFeatures({
  columnVisibilityFeature,
  rowPaginationFeature,
  rowSortingFeature,
});
const columnHelper = createColumnHelper<typeof features, WarehouseStock>();
const emptyStocks: WarehouseStock[] = [];

const formatRupiah = (value: number) =>
  new Intl.NumberFormat('id-ID', {
    style: 'currency',
    currency: 'IDR',
    maximumFractionDigits: 0,
  }).format(value);

interface InventoryStockTableProps {
  lowStockOnly: boolean;
  onLowStockOnlyChange: (value: boolean) => void;
  onSelectOutbound: (stock: WarehouseStock) => void;
  onSelectTransfer: (stock: WarehouseStock) => void;
}

export function InventoryStockTable({
  lowStockOnly,
  onLowStockOnlyChange,
  onSelectOutbound,
  onSelectTransfer,
}: InventoryStockTableProps) {
  const [searchInput, setSearchInput] = useState('');
  const [selectedWarehouseId, setSelectedWarehouseId] = useState<string>('');
  const [exportingFormat, setExportingFormat] = useState<'excel' | 'pdf' | null>(null);

  const [pagination, setPagination] = useState<PaginationState>({
    pageIndex: 0,
    pageSize: 10,
  });

  const [sorting, setSorting] = useState<SortingState>([
    { id: 'sku', desc: false },
  ]);

  const debouncedSearch = useDebounce(searchInput, 350);

  const queryParams = useMemo(
    () => ({
      page: pagination.pageIndex + 1,
      pageSize: pagination.pageSize,
      search: debouncedSearch || undefined,
      warehouseId: selectedWarehouseId || undefined,
      lowStockOnly,
      sortBy: sorting[0]?.id ?? 'sku',
      sortDesc: sorting[0]?.desc ?? false,
    }),
    [pagination, debouncedSearch, selectedWarehouseId, lowStockOnly, sorting]
  );

  const { data, isLoading, isFetching, isError, error, refetch } = useWarehouseStocks(queryParams);
  const { data: warehouses = [] } = useWarehouses();

  const columns = useMemo(
    () => columnHelper.columns([
      columnHelper.accessor('sku', {
        id: 'sku',
        header: 'SKU',
        enableSorting: true,
        cell: (info) => (
          <span className="font-mono text-xs font-semibold text-slate-800">
            {info.getValue()}
          </span>
        ),
      }),
      columnHelper.accessor('productName', {
        id: 'productName',
        header: 'Nama Produk',
        enableSorting: true,
        cell: (info) => (
          <div>
            <p className="font-medium text-slate-900">{info.getValue()}</p>
            <p className="text-xs text-slate-500">
              Harga Satuan: {formatRupiah(info.row.original.unitPrice)}
            </p>
          </div>
        ),
      }),
      columnHelper.accessor('warehouseName', {
        id: 'warehouse',
        header: 'Lokasi Gudang',
        enableSorting: true,
        cell: (info) => (
          <div>
            <span className="inline-block rounded bg-slate-100 px-2 py-0.5 font-mono text-xs font-medium text-slate-700">
              {info.row.original.warehouseCode}
            </span>
            <p className="mt-0.5 text-xs text-slate-600">{info.getValue()}</p>
          </div>
        ),
      }),
      columnHelper.accessor('quantity', {
        id: 'quantity',
        header: 'Stok Tersedia',
        enableSorting: true,
        cell: (info) => {
          const row = info.row.original;
          return (
            <div className="flex items-center gap-2">
              <span
                className={`text-sm font-bold ${
                  row.isLowStock ? 'text-red-600' : 'text-slate-900'
                }`}
              >
                {row.quantity} {row.unit}
              </span>
              <span className="text-xs text-slate-400">(Min: {row.minimumStock})</span>
            </div>
          );
        },
      }),
      columnHelper.display({
        id: 'status',
        header: 'Status & Concurrency',
        cell: (info) => {
          const row = info.row.original;
          return (
            <div className="flex flex-col items-start gap-1">
              {row.isLowStock ? (
                <span className="inline-flex items-center rounded-full bg-red-100 px-2.5 py-0.5 text-xs font-semibold text-red-700">
                  Stok Kritis
                </span>
              ) : (
                <span className="inline-flex items-center rounded-full bg-emerald-100 px-2.5 py-0.5 text-xs font-semibold text-emerald-700">
                  Aman
                </span>
              )}
              <span
                className="inline-flex items-center gap-1 font-mono text-[11px] text-slate-400"
                title="PostgreSQL xmin Optimistic Concurrency Token"
              >
                <ShieldCheck className="h-3 w-3 text-slate-400" />
                xmin:{row.version}
              </span>
            </div>
          );
        },
      }),
      columnHelper.display({
        id: 'actions',
        header: 'Mutasi Stok',
        cell: (info) => {
          const row = info.row.original;
          return (
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => onSelectOutbound(row)}
                disabled={row.quantity === 0}
                className="rounded-lg border border-blue-200 bg-blue-50 px-2.5 py-1 text-xs font-semibold text-blue-700 transition hover:bg-blue-100 disabled:cursor-not-allowed disabled:opacity-40"
              >
                Kirim
              </button>
              <button
                type="button"
                onClick={() => onSelectTransfer(row)}
                disabled={row.quantity === 0}
                className="rounded-lg border border-indigo-200 bg-indigo-50 px-2.5 py-1 text-xs font-semibold text-indigo-700 transition hover:bg-indigo-100 disabled:cursor-not-allowed disabled:opacity-40"
              >
                Transfer
              </button>
            </div>
          );
        },
      }),
    ]),
    [onSelectOutbound, onSelectTransfer]
  );

  const table = useTable({
    features,
    data: data?.items ?? emptyStocks,
    columns,
    pageCount: data?.totalPages ?? -1,
    state: {
      pagination,
      sorting,
    },
    onPaginationChange: setPagination,
    onSortingChange: (updater) => {
      setSorting(updater);
      setPagination((prev) => ({ ...prev, pageIndex: 0 }));
    },
    manualPagination: true,
    manualSorting: true,
  });

  const handleExport = async (format: 'excel' | 'pdf') => {
    try {
      setExportingFormat(format);
      await inventoryApi.downloadMovementsReport(format, selectedWarehouseId || undefined);
    } catch (err) {
      alert(extractApiErrorMessage(err));
    } finally {
      setExportingFormat(null);
    }
  };

  return (
    <div className="rounded-xl border border-slate-200 bg-white shadow-xs">
      {/* Toolbar Filter & Export */}
      <div className="flex flex-col gap-3 border-b border-slate-200 p-4 lg:flex-row lg:items-center lg:justify-between">
        <div className="flex flex-1 flex-wrap items-center gap-3">
          {/* Search Input */}
          <div className="relative min-w-[240px] flex-1 sm:max-w-xs">
            <Search className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              value={searchInput}
              onChange={(e) => {
                setSearchInput(e.target.value);
                setPagination((prev) => ({ ...prev, pageIndex: 0 }));
              }}
              placeholder="Cari SKU, produk, atau gudang..."
              className="w-full rounded-lg border border-slate-300 py-2 pr-3 pl-9 text-sm text-slate-800 placeholder:text-slate-400 focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20 focus:outline-hidden"
            />
          </div>

          {/* Filter Gudang */}
          <select
            value={selectedWarehouseId}
            onChange={(e) => {
              setSelectedWarehouseId(e.target.value);
              setPagination((prev) => ({ ...prev, pageIndex: 0 }));
            }}
            className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-700 focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20 focus:outline-hidden"
          >
            <option value="">Semua Gudang</option>
            {warehouses.map((wh) => (
              <option key={wh.id} value={wh.id}>
                {wh.code} — {wh.name}
              </option>
            ))}
          </select>

          {/* Toggle Stok Kritis */}
          <label className="inline-flex cursor-pointer items-center gap-2 rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-medium text-slate-700 select-none hover:bg-slate-100">
            <input
              type="checkbox"
              checked={lowStockOnly}
              onChange={(e) => {
                onLowStockOnlyChange(e.target.checked);
                setPagination((prev) => ({ ...prev, pageIndex: 0 }));
              }}
              className="h-4 w-4 rounded border-slate-300 text-blue-600 focus:ring-blue-500"
            />
            Stok Kritis Saja
          </label>
        </div>

        {/* Tombol Refresh & Export Laporan */}
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => refetch()}
            disabled={isFetching}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs font-medium text-slate-700 transition hover:bg-slate-50 disabled:opacity-50"
            title="Muat ulang data stok terbaru"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${isFetching ? 'animate-spin text-blue-600' : ''}`} />
            Refresh
          </button>

          <button
            type="button"
            onClick={() => handleExport('excel')}
            disabled={exportingFormat !== null}
            className="inline-flex items-center gap-1.5 rounded-lg border border-emerald-300 bg-emerald-50 px-3 py-2 text-xs font-semibold text-emerald-800 transition hover:bg-emerald-100 disabled:opacity-50"
          >
            <Download className="h-3.5 w-3.5" />
            {exportingFormat === 'excel' ? 'Mengunduh...' : 'Export Excel'}
          </button>

          <button
            type="button"
            onClick={() => handleExport('pdf')}
            disabled={exportingFormat !== null}
            className="inline-flex items-center gap-1.5 rounded-lg border border-rose-300 bg-rose-50 px-3 py-2 text-xs font-semibold text-rose-800 transition hover:bg-rose-100 disabled:opacity-50"
          >
            <Download className="h-3.5 w-3.5" />
            {exportingFormat === 'pdf' ? 'Mengunduh...' : 'Export PDF'}
          </button>
        </div>
      </div>

      {/* State Error */}
      {isError && (
        <div className="m-4 rounded-lg border border-red-200 bg-red-50 p-4 text-sm text-red-700">
          {extractApiErrorMessage(error)}
        </div>
      )}

      {/* Tabel Data */}
      <div className="overflow-x-auto">
        <table className="w-full border-collapse text-left text-sm">
          <thead>
            {table.getHeaderGroups().map((headerGroup) => (
              <tr key={headerGroup.id} className="border-b border-slate-200 bg-slate-50/80 text-xs font-semibold tracking-wide text-slate-600 uppercase">
                {headerGroup.headers.map((header) => {
                  const canSort = header.column.getCanSort();
                  const sorted = header.column.getIsSorted();

                  return (
                    <th key={header.id} className="px-4 py-3.5">
                      {canSort ? (
                        <button
                          type="button"
                          onClick={header.column.getToggleSortingHandler()}
                          className="inline-flex items-center gap-1.5 hover:text-slate-900"
                        >
                          {flexRender(header.column.columnDef.header, header.getContext())}
                          {sorted === 'asc' && <ArrowUp className="h-3.5 w-3.5 text-blue-600" />}
                          {sorted === 'desc' && <ArrowDown className="h-3.5 w-3.5 text-blue-600" />}
                          {!sorted && <ArrowUpDown className="h-3.5 w-3.5 text-slate-400" />}
                        </button>
                      ) : (
                        flexRender(header.column.columnDef.header, header.getContext())
                      )}
                    </th>
                  );
                })}
              </tr>
            ))}
          </thead>

          <tbody className="divide-y divide-slate-100">
            {isLoading ? (
              <tr>
                <td colSpan={columns.length} className="px-4 py-10 text-center text-sm text-slate-500">
                  Memuat data stok gudang...
                </td>
              </tr>
            ) : table.getRowModel().rows.length === 0 ? (
              <tr>
                <td colSpan={columns.length} className="px-4 py-10 text-center text-sm text-slate-500">
                  Tidak ada data stok yang sesuai dengan filter pencarian.
                </td>
              </tr>
            ) : (
              table.getRowModel().rows.map((row) => (
                <tr key={row.id} className="transition hover:bg-slate-50/80">
                  {row.getVisibleCells().map((cell) => (
                    <td key={cell.id} className="px-4 py-3.5 align-middle">
                      {flexRender(cell.column.columnDef.cell, cell.getContext())}
                    </td>
                  ))}
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      {/* Footer Pagination Server-Side */}
      <div className="flex flex-col items-center justify-between gap-3 border-t border-slate-200 px-4 py-3 text-xs text-slate-600 sm:flex-row">
        <div className="flex items-center gap-2">
          <span>
            Total <strong className="text-slate-900">{data?.totalCount ?? 0}</strong> item stok
          </span>
          <span>•</span>
          <label className="inline-flex items-center gap-1.5">
            Baris per halaman:
            <select
              value={pagination.pageSize}
              onChange={(e) =>
                setPagination({ pageIndex: 0, pageSize: Number(e.target.value) })
              }
              className="rounded border border-slate-300 bg-white px-2 py-1 text-xs font-medium text-slate-700"
            >
              {[5, 10, 20, 50].map((size) => (
                <option key={size} value={size}>
                  {size}
                </option>
              ))}
            </select>
          </label>
        </div>

        <div className="flex items-center gap-2">
          <span>
            Halaman <strong className="text-slate-900">{(data?.page ?? 1)}</strong> dari{' '}
            <strong className="text-slate-900">{Math.max(1, data?.totalPages ?? 1)}</strong>
          </span>
          <div className="inline-flex items-center gap-1">
            <button
              type="button"
              onClick={() => table.previousPage()}
              disabled={!table.getCanPreviousPage()}
              className="rounded-lg border border-slate-300 bg-white p-1.5 text-slate-700 transition hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-40"
            >
              <ChevronLeft className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={() => table.nextPage()}
              disabled={!table.getCanNextPage()}
              className="rounded-lg border border-slate-300 bg-white p-1.5 text-slate-700 transition hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-40"
            >
              <ChevronRight className="h-4 w-4" />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
