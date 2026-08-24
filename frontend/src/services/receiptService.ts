import { apiClient } from './apiClient';
import type { Receipt } from '@/types';

export const receiptService = {
  async generateCustomerReceipt(orderId: string): Promise<Receipt> {
    const res = await apiClient.post<Receipt>(`/orders/${orderId}/receipts/customer`);
    if (!res.data) throw new Error(res.message || 'Failed to generate customer receipt');
    return res.data;
  },

  async generateWorkerReceipt(orderId: string): Promise<Receipt> {
    const res = await apiClient.post<Receipt>(`/orders/${orderId}/receipts/worker`);
    if (!res.data) throw new Error(res.message || 'Failed to generate worker receipt');
    return res.data;
  },

  async getReceipt(id: string): Promise<Receipt> {
    const res = await apiClient.get<Receipt>(`/receipts/${id}`);
    if (!res.data) throw new Error(res.message || 'Receipt not found');
    return res.data;
  },

  async getOrderReceipts(orderId: string): Promise<Receipt[]> {
    const res = await apiClient.get<Receipt[]>(`/orders/${orderId}/receipts`);
    return res.data || [];
  },
};
