import { useMemo, useState } from 'react';
import {
  columnVisibilityFeature,
  createColumnHelper,
  FlexRender,
  rowPaginationFeature,
  tableFeatures,
  useTable,
  type PaginationState,
} from '@tanstack/react-table';
import {
  ChevronLeft,
  ChevronRight,
  Eye,
  PackageCheck,
  Plus,
  Search,
} from 'lucide-react';
import { extractApiErrorMessage } from '../../api/axiosClient';
import { useDebounce } from '../../hooks/useDebounce';
import { usePurchaseOrders, useReceivePurchaseOrder } from '../../hooks/usePurchaseOrders';
import type { PurchaseOrderStatus, PurchaseOrderSummary } from '../../types/erp';
import { CreatePurchaseOrderModal } from './CreatePurchaseOrderModal';
import { PurchaseOrderDetailModal } from './PurchaseOrderDetailModal';

const features = tableFeatures({
  columnVisibilityFeature,
  rowPaginationFeature,
});

const columnHelper = createColumnHelper<typeof features, PurchaseOrderSummary>();
const emptyPurchaseOrders: PurchaseOrderSummary[] = [];

const formatRupiah = (value: number) =>
  new Intl.NumberFormat('id-ID', {
    style: 'currency',
    currency: 'IDR',
    maximumFractionDigits: 0,
  }).format(value);

const statusBadgeStyles: Record<PurchaseOrderStatus, string> = {
  Draft: 'bg-slate-100 text-slate-700',
  Submitted: 'bg-amber-100 text-amber-800',
  Received: 'bg-emerald-100 text-emerald-800',
  Cancelled: 'bg-red-100 text-red-700',
};

export function PurchaseOrderList() {
  const [searchInput, setSearchInput] = useState('');
  const [statusFilter, setStatusFilter] = useState<PurchaseOrderStatus | ''>('');
  const [isCreateOpen, setIsCreateOpen] = useState(false);
  const [selectedPoId, setSelectedPoId] = useState<string | null>(null);

  const [pagination, setPagination] = useState<PaginationState>({
    pageIndex: 0,
    pageSize: 10,
  });

  const debouncedSearch = useDebounce(searchInput, 350);

  const { data, isLoading } = usePurchaseOrders({
    page: pagination.pageIndex + 1,
    pageSize: pagination.pageSize,
    status: statusFilter || undefined,
    search: debouncedSearch || undefined,
  });

  const receiveMutation = useReceivePurchaseOrder();

  const columns = useMemo(
    () => columnHelper.columns([
      columnHelper.accessor('poNumber', {
        header: 'Nomor PO',
        cell: (info) => (
          <div>
            <span className="font-mono text-xs font-bold text-blue-700">{info.getValue()}</span>
            <p className="text-[11px] text-slate-400">
              {new Date(info.row.original.orderDate).toLocaleDateString('id-ID')}
            </p>
          </div>
        ),
      }),
      columnHelper.accessor('supplierName', {
        header: 'Supplier',
        cell: (info) => <span className="font-medium text-slate-900">{info.getValue()}</span>,
      }),
      columnHelper.accessor('targetWarehouseName', {
        header: 'Gudang Tujuan',
        cell: (info) => (
          <div>
            <span className="rounded bg-slate-100 px-1.5 py-0.5 font-mono text-[11px] font-semibold text-slate-700">
              {info.row.original.targetWarehouseCode}
            </span>
            <p className="mt-0.5 text-xs text-slate-600">{info.getValue()}</p>
          </div>
        ),
      }),
      columnHelper.accessor('grandTotal', {
        header: 'Total (Inc. PPN)',
        cell: (info) => (
          <div>
            <span className="font-mono text-xs font-bold text-slate-900">
              {formatRupiah(info.getValue())}
            </span>
            <p className="text-[11px] text-slate-400">{info.row.original.itemCount} jenis item</p>
          </div>
        ),
      }),
      columnHelper.accessor('status', {
        header: 'Status',
        cell: (info) => {
          const status = info.getValue();
          return (
            <span
              className={`inline-flex rounded-full px-2.5 py-0.5 text-xs font-semibold ${statusBadgeStyles[status]}`}
            >
              {status}
            </span>
          );
        },
      }),
      columnHelper.display({
        id: 'actions',
        header: 'Aksi',
        cell: (info) => {
          const po = info.row.original;
          return (
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setSelectedPoId(po.id)}
                className="inline-flex items-center gap-1 rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50"
              >
                <Eye className="h-3.5 w-3.5" />
                Detail
              </button>

              {po.status === 'Submitted' && (
                <button
                  type="button"
                  disabled={receiveMutation.isPending}
                  onClick={async () => {
                    try {
                      await receiveMutation.mutateAsync(po.id);
                    } catch (err) {
                      alert(extractApiErrorMessage(err));
                    }
                  }}
                  className="inline-flex items-center gap-1 rounded-lg bg-emerald-600 px-2.5 py-1.5 text-xs font-semibold text-white hover:bg-emerald-700 disabled:opacity-50"
                >
                  <PackageCheck className="h-3.5 w-3.5" />
                  Receive
                </button>
              )}
            </div>
          );
        },
      }),
    ]),
    [receiveMutation]
  );

  const table = useTable({
    features,
    data: data?.items ?? emptyPurchaseOrders,
    columns,
    pageCount: data?.totalPages ?? -1,
    state: {
      pagination,
    },
    onPaginationChange: setPagination,
    manualPagination: true,
  });

  return (
    <div className="rounded-xl border border-slate-200 bg-white shadow-xs">
      {/* Toolbar PO */}
      <div className="flex flex-col gap-3 border-b border-slate-200 p-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex flex-1 flex-wrap items-center gap-3">
          <div className="relative min-w-[220px] flex-1 sm:max-w-xs">
            <Search className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              value={searchInput}
              onChange={(e) => {
                setSearchInput(e.target.value);
                setPagination((prev) => ({ ...prev, pageIndex: 0 }));
              }}
              placeholder="Cari nomor PO atau supplier..."
              className="w-full rounded-lg border border-slate-300 py-2 pr-3 pl-9 text-sm focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20 focus:outline-hidden"
            />
          </div>

          <select
            value={statusFilter}
            onChange={(e) => {
              setStatusFilter(e.target.value as PurchaseOrderStatus | '');
              setPagination((prev) => ({ ...prev, pageIndex: 0 }));
            }}
            className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-700 focus:border-blue-500 focus:outline-hidden"
          >
            <option value="">Semua Status</option>
            <option value="Draft">Draft</option>
            <option value="Submitted">Submitted</option>
            <option value="Received">Received</option>
            <option value="Cancelled">Cancelled</option>
          </select>
        </div>

        <button
          type="button"
          onClick={() => setIsCreateOpen(true)}
          className="inline-flex items-center gap-1.5 rounded-lg bg-blue-600 px-4 py-2 text-xs font-semibold text-white shadow-xs transition hover:bg-blue-700"
        >
          <Plus className="h-4 w-4" />
          Buat Purchase Order Baru
        </button>
      </div>

      {/* Tabel Data (TanStack Table v9) */}
      <div className="overflow-x-auto">
        <table className="w-full border-collapse text-left text-sm">
          <thead>
            {table.getHeaderGroups().map((headerGroup) => (
              <tr
                key={headerGroup.id}
                className="border-b border-slate-200 bg-slate-50/80 text-xs font-semibold tracking-wide text-slate-600 uppercase"
              >
                {headerGroup.headers.map((header) => (
                  <th key={header.id} className="px-4 py-3.5">
                    <FlexRender header={header} />
                  </th>
                ))}
              </tr>
            ))}
          </thead>

          <tbody className="divide-y divide-slate-100">
            {isLoading ? (
              <tr>
                <td colSpan={columns.length} className="px-4 py-10 text-center text-sm text-slate-500">
                  Memuat daftar Purchase Order...
                </td>
              </tr>
            ) : table.getRowModel().rows.length === 0 ? (
              <tr>
                <td colSpan={columns.length} className="px-4 py-10 text-center text-sm text-slate-500">
                  Belum ada Purchase Order. Klik "Buat Purchase Order Baru" untuk memulai.
                </td>
              </tr>
            ) : (
              table.getRowModel().rows.map((row) => (
                <tr key={row.id} className="transition hover:bg-slate-50/80">
                  {row.getVisibleCells().map((cell) => (
                    <td key={cell.id} className="px-4 py-3.5 align-middle">
                      <FlexRender cell={cell} />
                    </td>
                  ))}
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      {/* Pagination Footer */}
      <div className="flex items-center justify-between border-t border-slate-200 px-4 py-3 text-xs text-slate-600">
        <span>
          Total <strong className="text-slate-900">{data?.totalCount ?? 0}</strong> Purchase Order
        </span>
        <div className="flex items-center gap-2">
          <span>
            Halaman <strong className="text-slate-900">{data?.page ?? 1}</strong> dari{' '}
            <strong className="text-slate-900">{Math.max(1, data?.totalPages ?? 1)}</strong>
          </span>
          <button
            type="button"
            onClick={() => table.previousPage()}
            disabled={!table.getCanPreviousPage()}
            className="rounded-lg border border-slate-300 bg-white p-1.5 text-slate-700 hover:bg-slate-50 disabled:opacity-40"
          >
            <ChevronLeft className="h-4 w-4" />
          </button>
          <button
            type="button"
            onClick={() => table.nextPage()}
            disabled={!table.getCanNextPage()}
            className="rounded-lg border border-slate-300 bg-white p-1.5 text-slate-700 hover:bg-slate-50 disabled:opacity-40"
          >
            <ChevronRight className="h-4 w-4" />
          </button>
        </div>
      </div>

      {isCreateOpen && <CreatePurchaseOrderModal onClose={() => setIsCreateOpen(false)} />}
      {selectedPoId && (
        <PurchaseOrderDetailModal poId={selectedPoId} onClose={() => setSelectedPoId(null)} />
      )}
    </div>
  );
}
