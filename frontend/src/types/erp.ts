export interface PagedResult<T> {
  items: T[];
  totalCount: number;
  page: number;
  pageSize: number;
  totalPages: number;
}

export interface WarehouseOption {
  id: string;
  code: string;
  name: string;
  location: string;
}

export interface ProductOption {
  id: string;
  sku: string;
  name: string;
  unit: string;
  unitPrice: number;
  minimumStock: number;
}

export interface SupplierOption {
  id: string;
  name: string;
  contactEmail: string;
  phone: string;
}

export interface WarehouseStock {
  id: string;
  warehouseId: string;
  warehouseCode: string;
  warehouseName: string;
  productId: string;
  sku: string;
  productName: string;
  unit: string;
  unitPrice: number;
  quantity: number;
  minimumStock: number;
  isLowStock: boolean;
  version: number; // PostgreSQL xmin optimistic concurrency token
  updatedAt: string;
}

export interface InventoryQueryParams {
  page: number;
  pageSize: number;
  search?: string;
  warehouseId?: string;
  lowStockOnly?: boolean;
  sortBy?: string;
  sortDesc?: boolean;
}

export interface LowStockAlert {
  warehouseStockId: string;
  warehouseCode: string;
  warehouseName: string;
  sku: string;
  productName: string;
  unit: string;
  currentQuantity: number;
  minimumStock: number;
  deficit: number;
}

export interface LowStockSnapshot {
  lastCheckedAt: string | null;
  totalAlerts: number;
  alerts: LowStockAlert[];
}

export type PurchaseOrderStatus = 'Draft' | 'Submitted' | 'Received' | 'Cancelled';

export interface PurchaseOrderQueryParams {
  page: number;
  pageSize: number;
  status?: PurchaseOrderStatus;
  supplierId?: string;
  search?: string;
}

export interface PurchaseOrderSummary {
  id: string;
  poNumber: string;
  supplierName: string;
  targetWarehouseCode: string;
  targetWarehouseName: string;
  status: PurchaseOrderStatus;
  itemCount: number;
  subTotal: number;
  taxAmount: number;
  grandTotal: number;
  orderDate: string;
  receivedAt: string | null;
}

export interface PurchaseOrderItem {
  id: string;
  productId: string;
  sku: string;
  productName: string;
  unit: string;
  quantity: number;
  unitCost: number;
  lineTotal: number;
}

export interface PurchaseOrderDetail {
  id: string;
  poNumber: string;
  supplierId: string;
  supplierName: string;
  targetWarehouseId: string;
  targetWarehouseCode: string;
  targetWarehouseName: string;
  status: PurchaseOrderStatus;
  taxRate: number;
  subTotal: number;
  taxAmount: number;
  grandTotal: number;
  orderDate: string;
  receivedAt: string | null;
  items: PurchaseOrderItem[];
}

export interface CreatePurchaseOrderPayload {
  supplierId: string;
  targetWarehouseId: string;
  taxRate: number;
  submitImmediately: boolean;
  items: {
    productId: string;
    quantity: number;
    unitCost: number;
  }[];
}

export interface OutboundStockPayload {
  warehouseId: string;
  productId: string;
  quantity: number;
  referenceNumber: string;
  notes?: string;
}

export interface TransferStockPayload {
  sourceWarehouseId: string;
  destinationWarehouseId: string;
  productId: string;
  quantity: number;
  referenceNumber: string;
  notes?: string;
}