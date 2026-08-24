import { apiClient, ApiResponse } from './apiClient';

export interface CustomerApiRecord {
  id: string;
  customerNumber: string;
  customerSeq: number;
  name: string;
  phone: string;
  alternativePhone?: string | null;
  email?: string | null;
  address: string;
  city: string;
  reference?: string | null;
  notes?: string | null;
  createdAt: string;
  updatedAt: string;
  deletedAt?: string | null;
  _count?: {
    orders: number;
  };
  orders?: Array<{
    id: string;
    totalAmount: number;
    advancePaid: number;
    discount: number;
    bookingDate: string;
    deliveryDate: string;
    status: string;
  }>;
}

export interface PaginationMeta {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
}

export interface CreateCustomerInput {
  name: string;
  phone: string;
  alternativePhone?: string;
  email?: string;
  address: string;
  city: string;
  reference?: string;
  notes?: string;
}

export type UpdateCustomerInput = Partial<CreateCustomerInput>;

export interface GetCustomersParams {
  search?: string;
  sortBy?: string;
  page?: number;
  limit?: number;
}

export const customerService = {
  getCustomers: async (params?: GetCustomersParams): Promise<{ customers: CustomerApiRecord[]; pagination?: PaginationMeta }> => {
    const query = new URLSearchParams();
    if (params?.search) query.append('search', params.search);
    if (params?.sortBy) query.append('sortBy', params.sortBy);
    if (params?.page) query.append('page', String(params.page));
    if (params?.limit) query.append('limit', String(params.limit));

    const endpoint = `/customers${query.toString() ? `?${query.toString()}` : ''}`;
    const res = await apiClient.get<CustomerApiRecord[]>(endpoint);
    return {
      customers: res.data || [],
      pagination: (res as any).pagination,
    };
  },

  getCustomerById: async (id: string): Promise<CustomerApiRecord | null> => {
    const res = await apiClient.get<CustomerApiRecord>(`/customers/${id}`);
    return res.data || null;
  },

  createCustomer: async (data: CreateCustomerInput): Promise<CustomerApiRecord> => {
    const res = await apiClient.post<CustomerApiRecord>('/customers', data);
    if (!res.data) throw new Error(res.message || 'Failed to create customer');
    return res.data;
  },

  updateCustomer: async (id: string, data: UpdateCustomerInput): Promise<CustomerApiRecord> => {
    const res = await apiClient.put<CustomerApiRecord>(`/customers/${id}`, data);
    if (!res.data) throw new Error(res.message || 'Failed to update customer');
    return res.data;
  },

  deleteCustomer: async (id: string): Promise<void> => {
    await apiClient.delete(`/customers/${id}`);
  },
};
