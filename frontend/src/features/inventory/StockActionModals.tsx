import { useState } from 'react';
import { ArrowLeftRight, Send, X } from 'lucide-react';
import { extractApiErrorMessage } from '../../api/axiosClient';
import {
  useRecordOutbound,
  useTransferStock,
  useWarehouses,
} from '../../hooks/useInventory';
import type { WarehouseStock } from '../../types/erp';

interface OutboundModalProps {
  stock: WarehouseStock;
  onClose: () => void;
}

export function OutboundStockModal({ stock, onClose }: OutboundModalProps) {
  const [quantity, setQuantity] = useState(1);
  const [referenceNumber, setReferenceNumber] = useState(
    `DO-${new Date().toISOString().slice(0, 10).replace(/-/g, '')}-01`
  );
  const [notes, setNotes] = useState('');
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const outboundMutation = useRecordOutbound();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage(null);

    try {
      await outboundMutation.mutateAsync({
        warehouseId: stock.warehouseId,
        productId: stock.productId,
        quantity,
        referenceNumber,
        notes: notes.trim() || undefined,
      });
      onClose();
    } catch (err) {
      setErrorMessage(extractApiErrorMessage(err));
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4 backdrop-blur-xs">
      <div className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-6 shadow-xl">
        <div className="flex items-start justify-between border-b border-slate-100 pb-4">
          <div className="flex items-center gap-2.5">
            <div className="rounded-lg bg-blue-100 p-2 text-blue-700">
              <Send className="h-4 w-4" />
            </div>
            <div>
              <h3 className="text-base font-bold text-slate-900">Pengiriman Barang (Outbound)</h3>
              <p className="text-xs text-slate-500">
                {stock.warehouseCode} • {stock.sku}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-600"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="mt-4 space-y-4">
          <div className="rounded-xl bg-slate-50 p-3 text-xs">
            <p className="font-semibold text-slate-800">{stock.productName}</p>
            <div className="mt-1 flex items-center justify-between text-slate-600">
              <span>
                Stok Tersedia: <strong className="text-slate-900">{stock.quantity} {stock.unit}</strong>
              </span>
              <span className="font-mono text-[11px] text-slate-400">xmin:{stock.version}</span>
            </div>
          </div>

          {errorMessage && (
            <div className="rounded-lg border border-red-200 bg-red-50 p-3 text-xs font-medium text-red-700">
              {errorMessage}
            </div>
          )}

          <div>
            <label className="mb-1 block text-xs font-semibold text-slate-700">
              Jumlah Keluar ({stock.unit})
            </label>
            <input
              type="number"
              min={1}
              required
              value={quantity}
              onChange={(e) => setQuantity(Number(e.target.value))}
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20 focus:outline-hidden"
            />
            <p className="mt-1 text-[11px] text-slate-400">
              *Mencoba input melebihi stok akan divalidasi oleh Domain Entity & PostgreSQL xmin.
            </p>
          </div>

          <div>
            <label className="mb-1 block text-xs font-semibold text-slate-700">
              Nomor Delivery Order (DO)
            </label>
            <input
              type="text"
              required
              value={referenceNumber}
              onChange={(e) => setReferenceNumber(e.target.value)}
              placeholder="Contoh: DO-20261216-001"
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20 focus:outline-hidden"
            />
          </div>

          <div>
            <label className="mb-1 block text-xs font-semibold text-slate-700">
              Catatan Pengiriman (Opsional)
            </label>
            <input
              type="text"
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Nama ekspedisi atau tujuan klien..."
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20 focus:outline-hidden"
            />
          </div>

          <div className="flex justify-end gap-2 border-t border-slate-100 pt-4">
            <button
              type="button"
              onClick={onClose}
              className="rounded-lg border border-slate-300 px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
            >
              Batal
            </button>
            <button
              type="submit"
              disabled={outboundMutation.isPending}
              className="rounded-lg bg-blue-600 px-4 py-2 text-xs font-semibold text-white hover:bg-blue-700 disabled:opacity-50"
            >
              {outboundMutation.isPending ? 'Memproses...' : 'Proses Pengiriman'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

interface TransferModalProps {
  stock: WarehouseStock;
  onClose: () => void;
}

export function TransferStockModal({ stock, onClose }: TransferModalProps) {
  const { data: warehouses = [] } = useWarehouses();
  const destinationOptions = warehouses.filter((w) => w.id !== stock.warehouseId);

  const [destinationWarehouseId, setDestinationWarehouseId] = useState('');
  const [quantity, setQuantity] = useState(1);
  const [referenceNumber, setReferenceNumber] = useState(
    `TRF-${new Date().toISOString().slice(0, 10).replace(/-/g, '')}-01`
  );
  const [notes, setNotes] = useState('');
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const transferMutation = useTransferStock();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage(null);

    if (!destinationWarehouseId) {
      setErrorMessage('Pilih gudang tujuan terlebih dahulu.');
      return;
    }

    try {
      await transferMutation.mutateAsync({
        sourceWarehouseId: stock.warehouseId,
        destinationWarehouseId,
        productId: stock.productId,
        quantity,
        referenceNumber,
        notes: notes.trim() || undefined,
      });
      onClose();
    } catch (err) {
      setErrorMessage(extractApiErrorMessage(err));
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4 backdrop-blur-xs">
      <div className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-6 shadow-xl">
        <div className="flex items-start justify-between border-b border-slate-100 pb-4">
          <div className="flex items-center gap-2.5">
            <div className="rounded-lg bg-indigo-100 p-2 text-indigo-700">
              <ArrowLeftRight className="h-4 w-4" />
            </div>
            <div>
              <h3 className="text-base font-bold text-slate-900">Transfer Antar Gudang</h3>
              <p className="text-xs text-slate-500">
                Dari {stock.warehouseName} ({stock.sku})
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-600"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="mt-4 space-y-4">
          <div className="rounded-xl bg-slate-50 p-3 text-xs">
            <p className="font-semibold text-slate-800">{stock.productName}</p>
            <p className="mt-1 text-slate-600">
              Stok Asal Tersedia: <strong className="text-slate-900">{stock.quantity} {stock.unit}</strong>
            </p>
          </div>

          {errorMessage && (
            <div className="rounded-lg border border-red-200 bg-red-50 p-3 text-xs font-medium text-red-700">
              {errorMessage}
            </div>
          )}

          <div>
            <label className="mb-1 block text-xs font-semibold text-slate-700">Gudang Tujuan</label>
            <select
              required
              value={destinationWarehouseId}
              onChange={(e) => setDestinationWarehouseId(e.target.value)}
              className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20 focus:outline-hidden"
            >
              <option value="">-- Pilih Gudang Tujuan --</option>
              {destinationOptions.map((wh) => (
                <option key={wh.id} value={wh.id}>
                  {wh.code} — {wh.name}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="mb-1 block text-xs font-semibold text-slate-700">
              Jumlah Transfer ({stock.unit})
            </label>
            <input
              type="number"
              min={1}
              max={stock.quantity}
              required
              value={quantity}
              onChange={(e) => setQuantity(Number(e.target.value))}
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20 focus:outline-hidden"
            />
          </div>

          <div>
            <label className="mb-1 block text-xs font-semibold text-slate-700">
              Nomor Referensi Transfer
            </label>
            <input
              type="text"
              required
              value={referenceNumber}
              onChange={(e) => setReferenceNumber(e.target.value)}
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20 focus:outline-hidden"
            />
          </div>

          <div>
            <label className="mb-1 block text-xs font-semibold text-slate-700">
              Catatan (Opsional)
            </label>
            <input
              type="text"
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Alasan realokasi stok..."
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20 focus:outline-hidden"
            />
          </div>

          <div className="flex justify-end gap-2 border-t border-slate-100 pt-4">
            <button
              type="button"
              onClick={onClose}
              className="rounded-lg border border-slate-300 px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
            >
              Batal
            </button>
            <button
              type="submit"
              disabled={transferMutation.isPending}
              className="rounded-lg bg-indigo-600 px-4 py-2 text-xs font-semibold text-white hover:bg-indigo-700 disabled:opacity-50"
            >
              {transferMutation.isPending ? 'Memindahkan...' : 'Konfirmasi Transfer'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
