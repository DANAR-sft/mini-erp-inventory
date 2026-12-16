import { useState } from 'react';
import { AlertTriangle, ChevronDown, ChevronUp, Clock } from 'lucide-react';
import { useLowStockAlerts } from '../../hooks/useInventory';

interface LowStockAlertBannerProps {
  onFilterLowStock: () => void;
}

export function LowStockAlertBanner({ onFilterLowStock }: LowStockAlertBannerProps) {
  const { data: snapshot, isLoading } = useLowStockAlerts();
  const [expanded, setExpanded] = useState(false);

  if (isLoading || !snapshot || snapshot.totalAlerts === 0) {
    return null;
  }

  const formattedTime = snapshot.lastCheckedAt
    ? new Date(snapshot.lastCheckedAt).toLocaleTimeString('id-ID', {
        hour: '2-digit',
        minute: '2-digit',
        second: '2-digit',
      })
    : '-';

  return (
    <div className="rounded-xl border border-amber-300 bg-amber-50/90 p-4 shadow-xs">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-start gap-3">
          <div className="rounded-lg bg-amber-100 p-2 text-amber-700">
            <AlertTriangle className="h-5 w-5" />
          </div>
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h3 className="text-sm font-semibold text-amber-950">
                Peringatan Stok Minimum ({snapshot.totalAlerts} Item Kritis)
              </h3>
              <span className="inline-flex items-center gap-1 rounded-full bg-amber-200/70 px-2.5 py-0.5 text-xs font-medium text-amber-900">
                <Clock className="h-3 w-3" />
                Worker Scan: {formattedTime}
              </span>
            </div>
            <p className="mt-0.5 text-xs text-amber-800">
              Terdeteksi otomatis oleh Background Worker (<code className="font-mono">LowStockMonitorWorker</code>). Segera ajukan Purchase Order untuk restock.
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={onFilterLowStock}
            className="rounded-lg bg-amber-600 px-3 py-1.5 text-xs font-medium text-white transition hover:bg-amber-700"
          >
            Filter Item Kritis
          </button>
          <button
            type="button"
            onClick={() => setExpanded((prev) => !prev)}
            className="inline-flex items-center gap-1 rounded-lg border border-amber-300 bg-white px-2.5 py-1.5 text-xs font-medium text-amber-900 transition hover:bg-amber-100"
          >
            {expanded ? (
              <>
                Sembunyikan <ChevronUp className="h-3.5 w-3.5" />
              </>
            ) : (
              <>
                Lihat Rincian <ChevronDown className="h-3.5 w-3.5" />
              </>
            )}
          </button>
        </div>
      </div>

      {expanded && (
        <div className="mt-3 grid gap-2 border-t border-amber-200/80 pt-3 sm:grid-cols-2 lg:grid-cols-4">
          {snapshot.alerts.map((alert) => (
            <div
              key={alert.warehouseStockId}
              className="rounded-lg border border-amber-200 bg-white p-2.5 text-xs shadow-2xs"
            >
              <div className="flex items-center justify-between font-semibold text-slate-800">
                <span>{alert.sku}</span>
                <span className="rounded bg-slate-100 px-1.5 py-0.5 font-mono text-[11px] text-slate-600">
                  {alert.warehouseCode}
                </span>
              </div>
              <p className="mt-1 truncate text-slate-600" title={alert.productName}>
                {alert.productName}
              </p>
              <div className="mt-2 flex items-center justify-between border-t border-slate-100 pt-1.5 text-[11px]">
                <span className="font-semibold text-red-600">
                  Sisa: {alert.currentQuantity} {alert.unit}
                </span>
                <span className="text-slate-500">
                  Min: {alert.minimumStock} (Kurang {alert.deficit})
                </span>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
