import { keepPreviousData, useQuery } from '@tanstack/react-query';
import { inventoryApi } from '../api/inventoryApi';
import type { InventoryQueryParams } from '../types/erp';

export const inventoryKeys = {
  all: ['inventory'] as const,
  stocks: (params: InventoryQueryParams) => [...inventoryKeys.all, 'stocks', params] as const,
  alerts: () => [...inventoryKeys.all, 'alerts'] as const,
  warehouses: () => ['master-data', 'warehouses'] as const,
};

export function useWarehouseStocks(params: InventoryQueryParams) {
  return useQuery({
    queryKey: inventoryKeys.stocks(params),
    queryFn: () => inventoryApi.getStocks(params),
    placeholderData: keepPreviousData,
  });
}

export function useLowStockAlerts() {
  return useQuery({
    queryKey: inventoryKeys.alerts(),
    queryFn: inventoryApi.getLowStockAlerts,
    refetchInterval: 30000, // Sinkronisasi berkala dengan LowStockMonitorWorker di backend
  });
}

export function useWarehouses() {
  return useQuery({
    queryKey: inventoryKeys.warehouses(),
    queryFn: inventoryApi.getWarehouses,
    staleTime: 5 * 60 * 1000,
  });
}
