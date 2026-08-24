import { apiClient } from './apiClient';
import type { PaymentRecord } from '@/types';

export interface CreatePaymentInput {
  orderId: string;
  amount: number;
  paymentType?: 'CASH' | 'BANK_TRANSFER' | 'OTHER' | 'ADVANCE' | 'PARTIAL' | 'FINAL';
  paymentDate?: string;
  notes?: string;
}

export const paymentService = {
  getPaymentsByOrder: async (orderId: string): Promise<PaymentRecord[]> => {
    const response = await apiClient.get<PaymentRecord[]>(`/payments/order/${orderId}`);
    return response.data || [];
  },

  createPayment: async (input: CreatePaymentInput): Promise<PaymentRecord> => {
    const response = await apiClient.post<PaymentRecord>('/payments', input);
    if (!response.data) throw new Error('Failed to record payment');
    return response.data;
  },

  deletePayment: async (id: string): Promise<void> => {
    await apiClient.delete<void>(`/payments/${id}`);
  },
};
