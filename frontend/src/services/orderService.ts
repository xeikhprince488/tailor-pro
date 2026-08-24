import { apiClient, type PaginationMeta } from './apiClient';
import type { Order, OrderStatus, OrderPriority, AssignmentStatus, PaymentStatus, TimelineEvent } from '@/types';

export interface BackendOrderMeasurement {
  id: string;
  orderId: string;
  measurementId?: string;
  measurementName: string;
  value: string;
  unit?: string;
  createdAt: string;
  updatedAt: string;
}

export interface BackendOrderHistory {
  id: string;
  orderId: string;
  event: string;
  description?: string;
  timestamp: string;
  createdAt: string;
}

export interface BackendOrder {
  id: string;
  orderNumber: string;
  orderSeq: number;
  customerId: string;
  customerNumber: number;
  customerName: string;
  customerPhone: string;
  categoryId: string;
  categoryName: string;
  bookingDate: string;
  deliveryDate: string;
  priority: OrderPriority;
  status: OrderStatus;
  assignmentStatus: AssignmentStatus;
  totalAmount: number;
  advancePaid: number;
  discount: number;
  remainingBalance: number;
  notes?: string;
  fabricColor?: string;
  fabricType?: string;
  collarStyle?: string;
  pocketStyle?: string;
  designNotes?: string;
  specialInstructions?: string;
  otherInstructions?: string;
  orderReferenceImage?: string;
  cancellationReason?: string;
  createdAt: string;
  updatedAt: string;
  deletedAt?: string | null;

  measurements?: BackendOrderMeasurement[];
  history?: BackendOrderHistory[];
  assignments?: Array<{
    id: string;
    workerId: string;
    status: string;
    worker?: {
      id: string;
      workerId: string;
      name: string;
      phone: string;
    };
  }>;
}

export interface CreateOrderInput {
  customerId: string;
  categoryId: string;
  bookingDate: string;
  deliveryDate: string;
  priority?: OrderPriority;
  status?: OrderStatus;
  totalAmount: number;
  advancePaid?: number;
  discount?: number;
  measurements: Record<string, string | number | boolean>;
  notes?: string;
  fabricColor?: string;
  fabricType?: string;
  collarStyle?: string;
  pocketStyle?: string;
  designNotes?: string;
  specialInstructions?: string;
  otherInstructions?: string;
  orderReferenceImage?: string;
}

export interface UpdateOrderInput {
  customerId?: string;
  categoryId?: string;
  bookingDate?: string;
  deliveryDate?: string;
  priority?: OrderPriority;
  status?: OrderStatus;
  totalAmount?: number;
  advancePaid?: number;
  discount?: number;
  measurements?: Record<string, string | number | boolean>;
  notes?: string;
  fabricColor?: string;
  fabricType?: string;
  collarStyle?: string;
  pocketStyle?: string;
  designNotes?: string;
  specialInstructions?: string;
  otherInstructions?: string;
  orderReferenceImage?: string;
  cancellationReason?: string;
}

export interface OrderQueryOptions {
  search?: string;
  status?: string;
  assignmentStatus?: string;
  workerId?: string;
  categoryId?: string;
  priority?: string;
  paymentStatus?: string;
  dateFilter?: string;
  startDate?: string;
  endDate?: string;
  sortBy?: string;
  page?: number;
  limit?: number;
}

export interface FetchOrdersResult {
  orders: Order[];
  pagination?: PaginationMeta;
}

export function transformBackendOrder(bOrder: BackendOrder): Order {
  const measurementMap: Record<string, string | number | boolean> = {};
  if (Array.isArray(bOrder.measurements)) {
    for (const m of bOrder.measurements) {
      const num = Number(m.value);
      if (!isNaN(num) && m.value.trim() !== '') {
        measurementMap[m.measurementName] = num;
      } else if (m.value === 'true' || m.value === 'false') {
        measurementMap[m.measurementName] = m.value === 'true';
      } else {
        measurementMap[m.measurementName] = m.value;
      }
    }
  }

  const timeline: TimelineEvent[] = Array.isArray(bOrder.history)
    ? bOrder.history.map((h) => ({
        id: h.id,
        title: h.event.replace(/_/g, ' '),
        timestamp: h.timestamp,
        description: h.description,
      }))
    : [];

  let activeWorkerId: string | undefined;
  let activeWorkerCode: string | undefined;
  let activeWorkerName: string | undefined;

  if (Array.isArray(bOrder.assignments) && bOrder.assignments.length > 0) {
    const activeAssign = bOrder.assignments.find((a) => a.status === 'ACTIVE') || bOrder.assignments[0];
    if (activeAssign && activeAssign.worker) {
      activeWorkerId = activeAssign.worker.id;
      activeWorkerCode = activeAssign.worker.workerId;
      activeWorkerName = activeAssign.worker.name;
    }
  }

  const advance = bOrder.advancePaid || 0;
  const disc = bOrder.discount || 0;
  const netTotal = Math.max(0, bOrder.totalAmount - disc);
  const remaining = typeof bOrder.remainingBalance === 'number' ? bOrder.remainingBalance : Math.max(0, netTotal - advance);

  let pStatus: PaymentStatus = 'UNPAID';
  if (advance > 0) {
    if (advance >= netTotal) {
      pStatus = 'PAID';
    } else {
      pStatus = 'PARTIALLY_PAID';
    }
  }

  return {
    id: bOrder.id,
    orderNumber: bOrder.orderNumber,
    customerId: bOrder.customerId,
    customerNumber: bOrder.customerNumber,
    customerName: bOrder.customerName,
    customerPhone: bOrder.customerPhone,
    categoryId: bOrder.categoryId,
    categoryName: bOrder.categoryName,
    measurements: measurementMap,
    bookingDate: bOrder.bookingDate,
    deliveryDate: bOrder.deliveryDate,
    priority: bOrder.priority || 'Normal',
    status: bOrder.status || 'Pending',
    totalAmount: bOrder.totalAmount,
    advancePaid: advance,
    discount: disc,
    remainingBalance: remaining,
    paymentStatus: pStatus,
    designNotes: bOrder.designNotes,
    specialInstructions: bOrder.specialInstructions,
    fabricColor: bOrder.fabricColor,
    fabricType: bOrder.fabricType,
    collarStyle: bOrder.collarStyle,
    pocketStyle: bOrder.pocketStyle,
    otherInstructions: bOrder.otherInstructions,
    orderReferenceImage: bOrder.orderReferenceImage,
    assignmentStatus: bOrder.assignmentStatus || 'Unassigned',
    workerId: activeWorkerId,
    workerCode: activeWorkerCode,
    workerName: activeWorkerName,
    cancellationReason: bOrder.cancellationReason,
    timeline,
    createdAt: typeof bOrder.createdAt === 'string' ? bOrder.createdAt : new Date(bOrder.createdAt).toISOString(),
    updatedAt: typeof bOrder.updatedAt === 'string' ? bOrder.updatedAt : new Date(bOrder.updatedAt).toISOString(),
  };
}

export const orderService = {
  getOrders: async (options?: OrderQueryOptions): Promise<FetchOrdersResult> => {
    const query = new URLSearchParams();
    if (options?.search) query.append('search', options.search);
    if (options?.status) query.append('status', options.status);
    if (options?.assignmentStatus) query.append('assignmentStatus', options.assignmentStatus);
    if (options?.workerId) query.append('workerId', options.workerId);
    if (options?.categoryId) query.append('categoryId', options.categoryId);
    if (options?.priority) query.append('priority', options.priority);
    if (options?.paymentStatus) query.append('paymentStatus', options.paymentStatus);
    if (options?.dateFilter) query.append('dateFilter', options.dateFilter);
    if (options?.startDate) query.append('startDate', options.startDate);
    if (options?.endDate) query.append('endDate', options.endDate);
    if (options?.sortBy) query.append('sortBy', options.sortBy);
    if (options?.page) query.append('page', String(options.page));
    if (options?.limit) query.append('limit', String(options.limit));

    const endpoint = `/orders${query.toString() ? `?${query.toString()}` : ''}`;
    const response = await apiClient.get<BackendOrder[]>(endpoint);
    const backendOrders = response.data || [];

    return {
      orders: backendOrders.map(transformBackendOrder),
      pagination: response.pagination,
    };
  },

  getOrderById: async (id: string): Promise<Order> => {
    const response = await apiClient.get<BackendOrder>(`/orders/${id}`);
    if (!response.data) throw new Error('Order not found');
    return transformBackendOrder(response.data);
  },

  createOrder: async (data: CreateOrderInput): Promise<Order> => {
    const response = await apiClient.post<BackendOrder>('/orders', data);
    if (!response.data) throw new Error('Failed to create order');
    return transformBackendOrder(response.data);
  },

  updateOrder: async (id: string, data: UpdateOrderInput): Promise<Order> => {
    const response = await apiClient.put<BackendOrder>(`/orders/${id}`, data);
    if (!response.data) throw new Error('Failed to update order');
    return transformBackendOrder(response.data);
  },

  updateOrderStatus: async (id: string, status: OrderStatus, cancellationReason?: string): Promise<Order> => {
    const response = await apiClient.patch<BackendOrder>(`/orders/${id}/status`, { status, cancellationReason });
    if (!response.data) throw new Error('Failed to update order status');
    return transformBackendOrder(response.data);
  },

  deleteOrder: async (id: string): Promise<void> => {
    await apiClient.delete(`/orders/${id}`);
  },
};
