import { CheckCircle2, PackageCheck, X, XCircle } from 'lucide-react';
import { extractApiErrorMessage } from '../../api/axiosClient';
import {
  useCancelPurchaseOrder,
  usePurchaseOrderDetail,
  useReceivePurchaseOrder,
  useSubmitPurchaseOrder,
} from '../../hooks/usePurchaseOrders';

const formatRupiah = (value: number) =>
  new Intl.NumberFormat('id-ID', {
    style: 'currency',
    currency: 'IDR',
    maximumFractionDigits: 0,
  }).format(value);

interface PurchaseOrderDetailModalProps {
  poId: string;
  onClose: () => void;
}

export function PurchaseOrderDetailModal({ poId, onClose }: PurchaseOrderDetailModalProps) {
  const { data: po, isLoading } = usePurchaseOrderDetail(poId);
  const submitMutation = useSubmitPurchaseOrder();
  const receiveMutation = useReceivePurchaseOrder();
  const cancelMutation = useCancelPurchaseOrder();

  const isMutating =
    submitMutation.isPending || receiveMutation.isPending || cancelMutation.isPending;

  const handleAction = async (action: 'submit' | 'receive' | 'cancel') => {
    try {
      if (action === 'submit') await submitMutation.mutateAsync(poId);
      if (action === 'receive') await receiveMutation.mutateAsync(poId);
      if (action === 'cancel') await cancelMutation.mutateAsync(poId);
    } catch (err) {
      alert(extractApiErrorMessage(err));
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-slate-900/50 p-4 backdrop-blur-xs">
      <div className="my-8 w-full max-w-3xl rounded-2xl border border-slate-200 bg-white p-6 shadow-xl">
        <div className="flex items-center justify-between border-b border-slate-200 pb-4">
          <div>
            <h3 className="text-lg font-bold text-slate-900">
              {isLoading ? 'Memuat Detail PO...' : po?.poNumber}
            </h3>
            {po && (
              <p className="text-xs text-slate-500">
                Supplier: <strong className="text-slate-700">{po.supplierName}</strong> • Tujuan:{' '}
                <strong className="text-slate-700">
                  {po.targetWarehouseCode} ({po.targetWarehouseName})
                </strong>
              </p>
            )}
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-600"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {isLoading || !po ? (
          <div className="py-12 text-center text-sm text-slate-500">Memuat rincian item...</div>
        ) : (
          <div className="mt-4 space-y-4">
            <div className="overflow-x-auto rounded-xl border border-slate-200">
              <table className="w-full text-left text-xs">
                <thead className="border-b border-slate-200 bg-slate-50 font-semibold text-slate-600 uppercase">
                  <tr>
                    <th className="px-3.5 py-2.5">SKU</th>
                    <th className="px-3.5 py-2.5">Produk</th>
                    <th className="px-3.5 py-2.5 text-right">Qty</th>
                    <th className="px-3.5 py-2.5 text-right">Harga Beli</th>
                    <th className="px-3.5 py-2.5 text-right">Total</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {po.items.map((item) => (
                    <tr key={item.id}>
                      <td className="px-3.5 py-2.5 font-mono font-semibold text-slate-800">
                        {item.sku}
                      </td>
                      <td className="px-3.5 py-2.5 text-slate-800">{item.productName}</td>
                      <td className="px-3.5 py-2.5 text-right font-medium">
                        {item.quantity} {item.unit}
                      </td>
                      <td className="px-3.5 py-2.5 text-right font-mono text-slate-600">
                        {formatRupiah(item.unitCost)}
                      </td>
                      <td className="px-3.5 py-2.5 text-right font-mono font-semibold text-slate-900">
                        {formatRupiah(item.lineTotal)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <div className="flex flex-col justify-between gap-4 rounded-xl bg-slate-50 p-4 sm:flex-row sm:items-center">
              <div className="text-xs text-slate-600">
                <p>
                  Status Saat Ini: <strong className="text-slate-900">{po.status}</strong>
                </p>
                {po.receivedAt && (
                  <p className="mt-0.5 text-emerald-700">
                    Diterima pada: {new Date(po.receivedAt).toLocaleString('id-ID')}
                  </p>
                )}
              </div>

              <div className="space-y-1 text-right text-xs">
                <p className="text-slate-600">
                  Subtotal: <strong className="font-mono text-slate-900">{formatRupiah(po.subTotal)}</strong>
                </p>
                <p className="text-slate-600">
                  PPN ({(po.taxRate * 100).toFixed(0)}%):{' '}
                  <strong className="font-mono text-slate-900">{formatRupiah(po.taxAmount)}</strong>
                </p>
                <p className="text-sm font-bold text-blue-700">
                  Grand Total: <span className="font-mono">{formatRupiah(po.grandTotal)}</span>
                </p>
              </div>
            </div>

            {/* Aksi State Machine PO */}
            <div className="flex flex-wrap items-center justify-end gap-2 border-t border-slate-200 pt-4">
              {(po.status === 'Draft' || po.status === 'Submitted') && (
                <button
                  type="button"
                  disabled={isMutating}
                  onClick={() => handleAction('cancel')}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-red-300 bg-red-50 px-3.5 py-2 text-xs font-semibold text-red-700 hover:bg-red-100 disabled:opacity-50"
                >
                  <XCircle className="h-4 w-4" />
                  Batalkan PO
                </button>
              )}

              {po.status === 'Draft' && (
                <button
                  type="button"
                  disabled={isMutating}
                  onClick={() => handleAction('submit')}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-blue-600 px-4 py-2 text-xs font-semibold text-white hover:bg-blue-700 disabled:opacity-50"
                >
                  <CheckCircle2 className="h-4 w-4" />
                  Submit ke Supplier
                </button>
              )}

              {po.status === 'Submitted' && (
                <button
                  type="button"
                  disabled={isMutating}
                  onClick={() => handleAction('receive')}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-600 px-4 py-2 text-xs font-semibold text-white shadow-xs hover:bg-emerald-700 disabled:opacity-50"
                >
                  <PackageCheck className="h-4 w-4" />
                  Terima Barang ke Gudang (Receive)
                </button>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
