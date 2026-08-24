import { apiClient } from './apiClient';

export type WorkerStatus = 'Active' | 'Inactive';

export interface WorkerApiRecord {
  id: string;
  workerId: string;       // e.g. WRK-0001
  workerNumber: number;   // 1, 2, 3...
  name: string;
  phone: string;
  notes?: string | null;
  status: WorkerStatus;
  createdAt: string;
  updatedAt: string;
  deletedAt?: string | null;
  _count?: {
    assignments: number;
  };
}

export interface CreateWorkerInput {
  name: string;
  phone: string;
  status?: WorkerStatus;
  notes?: string;
}

export type UpdateWorkerInput = Partial<CreateWorkerInput>;

export interface GetWorkersParams {
  search?: string;
  status?: string;
  sortBy?: string;
  page?: number;
  limit?: number;
}

export interface WorkerPaginationMeta {
  total: number;
  page: number;
  limit: number;
  totalPages: number;
}

export interface WorkerListApiResponse {
  workers: WorkerApiRecord[];
  pagination: WorkerPaginationMeta;
}

export const workerService = {
  getWorkers: async (params?: GetWorkersParams): Promise<WorkerListApiResponse> => {
    const query = new URLSearchParams();
    if (params?.search) query.append('search', params.search);
    if (params?.status) query.append('status', params.status);
    if (params?.sortBy) query.append('sortBy', params.sortBy);
    if (params?.page) query.append('page', String(params.page));
    if (params?.limit) query.append('limit', String(params.limit));

    const endpoint = `/workers${query.toString() ? `?${query.toString()}` : ''}`;
    const res = await apiClient.get<WorkerApiRecord[]>(endpoint);
    
    return {
      workers: res.data || [],
      pagination: res.pagination || {
        total: res.data ? res.data.length : 0,
        page: params?.page || 1,
        limit: params?.limit || 25,
        totalPages: 1,
      },
    };
  },

  getWorkerById: async (id: string): Promise<WorkerApiRecord | null> => {
    const res = await apiClient.get<WorkerApiRecord>(`/workers/${id}`);
    return res.data || null;
  },

  createWorker: async (data: CreateWorkerInput): Promise<WorkerApiRecord> => {
    const res = await apiClient.post<WorkerApiRecord>('/workers', data);
    if (!res.data) throw new Error(res.message || 'Failed to create worker');
    return res.data;
  },

  updateWorker: async (id: string, data: UpdateWorkerInput): Promise<WorkerApiRecord> => {
    const res = await apiClient.put<WorkerApiRecord>(`/workers/${id}`, data);
    if (!res.data) throw new Error(res.message || 'Failed to update worker');
    return res.data;
  },

  deleteWorker: async (id: string): Promise<void> => {
    await apiClient.delete(`/workers/${id}`);
  },
};
