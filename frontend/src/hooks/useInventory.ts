import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { inventoryApi } from '../api/inventoryApi';
import type {
  InventoryQueryParams,
  OutboundStockPayload,
  TransferStockPayload,
} from '../types/erp';

export const inventoryKeys = {
  all: ['inventory'] as const,
  stocks: (params: InventoryQueryParams) => [...inventoryKeys.all, 'stocks', params] as const,
  alerts: () => [...inventoryKeys.all, 'alerts'] as const,
  warehouses: () => ['master-data', 'warehouses'] as const,
  products: () => ['master-data', 'products'] as const,
  suppliers: () => ['master-data', 'suppliers'] as const,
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
    refetchInterval: 30000,
  });
}

export function useWarehouses() {
  return useQuery({
    queryKey: inventoryKeys.warehouses(),
    queryFn: inventoryApi.getWarehouses,
    staleTime: 5 * 60 * 1000,
  });
}

export function useProducts() {
  return useQuery({
    queryKey: inventoryKeys.products(),
    queryFn: inventoryApi.getProducts,
    staleTime: 5 * 60 * 1000,
  });
}

export function useSuppliers() {
  return useQuery({
    queryKey: inventoryKeys.suppliers(),
    queryFn: inventoryApi.getSuppliers,
    staleTime: 5 * 60 * 1000,
  });
}

export function useRecordOutbound() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (payload: OutboundStockPayload) => inventoryApi.recordOutbound(payload),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: inventoryKeys.all });
    },
  });
}

export function useTransferStock() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (payload: TransferStockPayload) => inventoryApi.transferStock(payload),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: inventoryKeys.all });
    },
  });
}
