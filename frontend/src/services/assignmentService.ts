import { apiClient } from './apiClient';

export interface WorkerAssignmentApiRecord {
  id: string;
  orderId: string;
  workerId: string;
  assignedAt: string;
  removedAt?: string | null;
  status: 'ACTIVE' | 'HISTORICAL';
  createdAt: string;
  updatedAt: string;
  worker: {
    id: string;
    workerId: string;
    workerNumber: number;
    name: string;
    phone: string;
    status: string;
  };
  order: {
    id: string;
    orderNumber: string;
    orderSeq: number;
    customerName: string;
    categoryName: string;
    status: string;
    assignmentStatus: string;
    deliveryDate: string;
  };
}

export interface AssignmentPaginationMeta {
  total: number;
  page: number;
  limit: number;
  totalPages: number;
}

export interface AssignmentListResponseData {
  assignments: WorkerAssignmentApiRecord[];
  pagination: AssignmentPaginationMeta;
}

export interface AssignmentSearchParams {
  search?: string;
  status?: string;
  workerId?: string;
  orderId?: string;
  sortBy?: string;
  page?: number;
  limit?: number;
}

export const assignmentService = {
  getAssignments: async (params?: AssignmentSearchParams): Promise<AssignmentListResponseData> => {
    const query = new URLSearchParams();
    if (params?.search) query.set('search', params.search);
    if (params?.status) query.set('status', params.status);
    if (params?.workerId) query.set('workerId', params.workerId);
    if (params?.orderId) query.set('orderId', params.orderId);
    if (params?.sortBy) query.set('sortBy', params.sortBy);
    if (params?.page) query.set('page', String(params.page));
    if (params?.limit) query.set('limit', String(params.limit));

    const queryString = query.toString();
    const endpoint = `/assignments${queryString ? `?${queryString}` : ''}`;
    const response = await apiClient.get<WorkerAssignmentApiRecord[]>(endpoint);
    return {
      assignments: response.data || [],
      pagination: response.pagination || { total: 0, page: 1, limit: 25, totalPages: 1 },
    };
  },

  assignWorker: async (orderId: string, workerId: string, allowReassign = false): Promise<WorkerAssignmentApiRecord> => {
    const response = await apiClient.post<WorkerAssignmentApiRecord>('/assignments', {
      orderId,
      workerId,
      allowReassign,
    });
    if (!response.data) throw new Error('Failed to create assignment');
    return response.data;
  },

  reassignWorker: async (orderId: string, workerId: string): Promise<WorkerAssignmentApiRecord> => {
    const response = await apiClient.post<WorkerAssignmentApiRecord>('/assignments/reassign', {
      orderId,
      workerId,
    });
    if (!response.data) throw new Error('Failed to reassign worker');
    return response.data;
  },

  unassignWorker: async (orderId: string): Promise<void> => {
    await apiClient.delete<void>(`/assignments/order/${orderId}`);
  },
};
