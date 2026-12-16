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
