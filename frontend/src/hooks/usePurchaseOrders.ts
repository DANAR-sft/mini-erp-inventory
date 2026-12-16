import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { purchaseOrderApi } from '../api/purchaseOrderApi';
import type { CreatePurchaseOrderPayload, PurchaseOrderQueryParams } from '../types/erp';
import { inventoryKeys } from './useInventory';

export const poKeys = {
  all: ['purchase-orders'] as const,
  list: (params: PurchaseOrderQueryParams) => [...poKeys.all, 'list', params] as const,
  detail: (id: string) => [...poKeys.all, 'detail', id] as const,
};

export function usePurchaseOrders(params: PurchaseOrderQueryParams) {
  return useQuery({
    queryKey: poKeys.list(params),
    queryFn: () => purchaseOrderApi.getPurchaseOrders(params),
    placeholderData: keepPreviousData,
  });
}

export function usePurchaseOrderDetail(id: string | null) {
  return useQuery({
    queryKey: poKeys.detail(id ?? ''),
    queryFn: () => purchaseOrderApi.getPurchaseOrderById(id!),
    enabled: Boolean(id),
  });
}

export function useCreatePurchaseOrder() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (payload: CreatePurchaseOrderPayload) =>
      purchaseOrderApi.createPurchaseOrder(payload),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: poKeys.all });
    },
  });
}

export function useSubmitPurchaseOrder() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (id: string) => purchaseOrderApi.submitPurchaseOrder(id),
    onSuccess: (_, id) => {
      queryClient.invalidateQueries({ queryKey: poKeys.all });
      queryClient.invalidateQueries({ queryKey: poKeys.detail(id) });
    },
  });
}

export function useReceivePurchaseOrder() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (id: string) => purchaseOrderApi.receivePurchaseOrder(id),
    onSuccess: (_, id) => {
      queryClient.invalidateQueries({ queryKey: poKeys.all });
      queryClient.invalidateQueries({ queryKey: poKeys.detail(id) });
      queryClient.invalidateQueries({ queryKey: inventoryKeys.all });
    },
  });
}

export function useCancelPurchaseOrder() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (id: string) => purchaseOrderApi.cancelPurchaseOrder(id),
    onSuccess: (_, id) => {
      queryClient.invalidateQueries({ queryKey: poKeys.all });
      queryClient.invalidateQueries({ queryKey: poKeys.detail(id) });
    },
  });
}
