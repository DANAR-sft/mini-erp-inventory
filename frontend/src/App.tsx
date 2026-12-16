import { useState } from 'react';
import { Boxes, ClipboardList, Warehouse } from 'lucide-react';
import { InventoryStockTable } from './features/inventory/InventoryStockTable';
import { LowStockAlertBanner } from './features/inventory/LowStockAlertBanner';
import { OutboundStockModal, TransferStockModal } from './features/inventory/StockActionModals';
import { PurchaseOrderList } from './features/purchase-orders/PurchaseOrderList';
import type { WarehouseStock } from './types/erp';

type ActiveTab = 'inventory' | 'purchase-orders';

export function App() {
  const [activeTab, setActiveTab] = useState<ActiveTab>('inventory');
  const [lowStockOnly, setLowStockOnly] = useState(false);
  const [outboundTarget, setOutboundTarget] = useState<WarehouseStock | null>(null);
  const [transferTarget, setTransferTarget] = useState<WarehouseStock | null>(null);

  return (
    <div className="min-h-screen bg-slate-100/80 text-slate-900">
      <header className="sticky top-0 z-20 border-b border-slate-200 bg-white/95 backdrop-blur-xs">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-4 px-4 py-3.5 sm:px-6">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-blue-600 text-white shadow-xs">
              <Warehouse className="h-5 w-5" />
            </div>
            <div>
              <h1 className="text-base font-bold tracking-tight text-slate-900">
                Mini ERP — Inventory & Procurement
              </h1>
              <p className="text-xs text-slate-500">
                Multi-Warehouse Stock Control • ACID & Optimistic Concurrency
              </p>
            </div>
          </div>

          <nav className="flex items-center gap-1 rounded-xl bg-slate-100 p-1">
            <button
              type="button"
              onClick={() => setActiveTab('inventory')}
              className={`inline-flex items-center gap-2 rounded-lg px-3.5 py-2 text-xs font-semibold transition ${
                activeTab === 'inventory'
                  ? 'bg-white text-blue-700 shadow-2xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <Boxes className="h-4 w-4" />
              Stok Gudang
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('purchase-orders')}
              className={`inline-flex items-center gap-2 rounded-lg px-3.5 py-2 text-xs font-semibold transition ${
                activeTab === 'purchase-orders'
                  ? 'bg-white text-blue-700 shadow-2xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <ClipboardList className="h-4 w-4" />
              Purchase Orders (B2B)
            </button>
          </nav>
        </div>
      </header>

      <main className="mx-auto max-w-7xl space-y-5 px-4 py-6 sm:px-6">
        <LowStockAlertBanner
          onFilterLowStock={() => {
            setActiveTab('inventory');
            setLowStockOnly(true);
          }}
        />

        {activeTab === 'inventory' ? (
          <InventoryStockTable
            lowStockOnly={lowStockOnly}
            onLowStockOnlyChange={setLowStockOnly}
            onSelectOutbound={setOutboundTarget}
            onSelectTransfer={setTransferTarget}
          />
        ) : (
          <PurchaseOrderList />
        )}
      </main>

      {outboundTarget && (
        <OutboundStockModal stock={outboundTarget} onClose={() => setOutboundTarget(null)} />
      )}
      {transferTarget && (
        <TransferStockModal stock={transferTarget} onClose={() => setTransferTarget(null)} />
      )}
    </div>
  );
}

export default App;
