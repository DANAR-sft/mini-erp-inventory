import { apiClient } from './axiosClient';
import type {
  CreatePurchaseOrderPayload,
  PagedResult,
  PurchaseOrderDetail,
  PurchaseOrderQueryParams,
  PurchaseOrderSummary,
} from '../types/erp';

export const purchaseOrderApi = {
  getPurchaseOrders: async (
    params: PurchaseOrderQueryParams
  ): Promise<PagedResult<PurchaseOrderSummary>> => {
    const cleanParams = {
      page: params.page,
      pageSize: params.pageSize,
      ...(params.status ? { status: params.status } : {}),
      ...(params.supplierId ? { supplierId: params.supplierId } : {}),
      ...(params.search ? { search: params.search } : {}),
    };

    const { data } = await apiClient.get<PagedResult<PurchaseOrderSummary>>('/purchase-orders', {
      params: cleanParams,
    });
    return data;
  },

  getPurchaseOrderById: async (id: string): Promise<PurchaseOrderDetail> => {
    const { data } = await apiClient.get<PurchaseOrderDetail>(`/purchase-orders/${id}`);
    return data;
  },

  createPurchaseOrder: async (
    payload: CreatePurchaseOrderPayload
  ): Promise<PurchaseOrderDetail> => {
    const { data } = await apiClient.post<PurchaseOrderDetail>('/purchase-orders', payload);
    return data;
  },

  submitPurchaseOrder: async (id: string): Promise<PurchaseOrderDetail> => {
    const { data } = await apiClient.post<PurchaseOrderDetail>(`/purchase-orders/${id}/submit`);
    return data;
  },

  receivePurchaseOrder: async (id: string): Promise<PurchaseOrderDetail> => {
    const { data } = await apiClient.post<PurchaseOrderDetail>(`/purchase-orders/${id}/receive`);
    return data;
  },

  cancelPurchaseOrder: async (id: string): Promise<PurchaseOrderDetail> => {
    const { data } = await apiClient.post<PurchaseOrderDetail>(`/purchase-orders/${id}/cancel`);
    return data;
  },
};
