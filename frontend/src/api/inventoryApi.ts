import { apiClient } from './axiosClient';
import type {
  InventoryQueryParams,
  LowStockSnapshot,
  OutboundStockPayload,
  PagedResult,
  ProductOption,
  SupplierOption,
  TransferStockPayload,
  WarehouseOption,
  WarehouseStock,
} from '../types/erp';

export const inventoryApi = {
  getStocks: async (params: InventoryQueryParams): Promise<PagedResult<WarehouseStock>> => {
    const cleanParams = {
      page: params.page,
      pageSize: params.pageSize,
      sortBy: params.sortBy || 'sku',
      sortDesc: params.sortDesc ?? false,
      ...(params.search ? { search: params.search } : {}),
      ...(params.warehouseId ? { warehouseId: params.warehouseId } : {}),
      ...(params.lowStockOnly ? { lowStockOnly: true } : {}),
    };

    const { data } = await apiClient.get<PagedResult<WarehouseStock>>('/inventory/stocks', {
      params: cleanParams,
    });
    return data;
  },

  getLowStockAlerts: async (): Promise<LowStockSnapshot> => {
    const { data } = await apiClient.get<LowStockSnapshot>('/inventory/alerts');
    return data;
  },

  getWarehouses: async (): Promise<WarehouseOption[]> => {
    const { data } = await apiClient.get<WarehouseOption[]>('/master-data/warehouses');
    return data;
  },

  downloadMovementsReport: async (format: 'excel' | 'pdf', warehouseId?: string): Promise<void> => {
    const endpoint =
      format === 'excel'
        ? '/inventory/movements/export/excel'
        : '/inventory/movements/export/pdf';

    const response = await apiClient.get(endpoint, {
      params: warehouseId ? { warehouseId } : undefined,
      responseType: 'blob',
    });

    const ext = format === 'excel' ? 'xlsx' : 'pdf';
    const url = window.URL.createObjectURL(new Blob([response.data]));
    const link = document.createElement('a');
    link.href = url;
    link.setAttribute('download', `Mutasi-Stok-${new Date().toISOString().slice(0, 10)}.${ext}`);
    document.body.appendChild(link);
    link.click();
    link.remove();
    window.URL.revokeObjectURL(url);
  },

  getProducts: async (): Promise<ProductOption[]> => {
    const { data } = await apiClient.get<ProductOption[]>('/master-data/products');
    return data;
  },

  getSuppliers: async (): Promise<SupplierOption[]> => {
    const { data } = await apiClient.get<SupplierOption[]>('/master-data/suppliers');
    return data;
  },

  recordOutbound: async (payload: OutboundStockPayload): Promise<WarehouseStock> => {
    const { data } = await apiClient.post<WarehouseStock>('/inventory/outbound', payload);
    return data;
  },

  transferStock: async (payload: TransferStockPayload): Promise<void> => {
    await apiClient.post('/inventory/transfer', payload);
  },
};
