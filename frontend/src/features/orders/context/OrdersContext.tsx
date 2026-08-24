import { createContext, useContext, useState, useEffect, useCallback, type ReactNode } from 'react';
import { toast } from 'sonner';
import { orderService, type OrderQueryOptions, type CreateOrderInput, type UpdateOrderInput } from '@/services/orderService';
import { assignmentService } from '@/services/assignmentService';
import { paymentService, type CreatePaymentInput } from '@/services/paymentService';
import { receiptService } from '@/services/receiptService';
import type { Order, OrderStatus, Worker, TimelineEvent, Receipt } from '@/types';
import type { PaginationMeta } from '@/services/apiClient';

interface OrdersContextValue {
  orders: Order[];
  loading: boolean;
  error: string | null;
  pagination?: PaginationMeta;
  fetchOrders: (params?: OrderQueryOptions) => Promise<void>;
  addOrder: (data: CreateOrderInput) => Promise<Order>;
  updateOrder: (id: string, data: UpdateOrderInput) => Promise<Order>;
  updateOrderStatus: (id: string, status: OrderStatus, cancellationReason?: string) => Promise<Order>;
  deleteOrder: (id: string) => Promise<void>;
  duplicateOrder: (id: string) => Promise<Order | undefined>;
  getOrderById: (id: string) => Order | undefined;
  getOrdersByCustomerId: (customerId: string) => Order[];
  getOrdersByWorkerId: (workerId: string) => Order[];
  getCustomerStats: (customerId: string) => { totalOrders: number; pendingOrders: number; outstandingBalance: number };

  // Worker Assignment Methods
  assignWorkerToOrder: (orderId: string, worker: Worker, allowReassign?: boolean) => Promise<void>;
  unassignWorkerFromOrder: (orderId: string) => Promise<void>;
  logTimelineEvent: (orderId: string, title: string, description?: string) => void;

  // Payment Methods
  addPaymentToOrder: (input: CreatePaymentInput) => Promise<void>;
  deletePaymentFromOrder: (paymentId: string) => Promise<void>;

  // Receipt Methods (Module 9)
  generateCustomerReceipt: (orderId: string) => Promise<Receipt>;
  generateWorkerReceipt: (orderId: string) => Promise<Receipt>;
  getReceipt: (receiptId: string) => Promise<Receipt>;
  getOrderReceipts: (orderId: string) => Promise<Receipt[]>;
}

const OrdersContext = createContext<OrdersContextValue | null>(null);

export function useOrdersContext(): OrdersContextValue {
  const ctx = useContext(OrdersContext);
  if (!ctx) throw new Error('useOrdersContext must be inside OrdersProvider');
  return ctx;
}

export function OrdersProvider({ children }: { children: ReactNode }) {
  const [orders, setOrders] = useState<Order[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);
  const [pagination, setPagination] = useState<PaginationMeta | undefined>(undefined);

  const fetchOrders = useCallback(async (params?: OrderQueryOptions) => {
    try {
      setLoading(true);
      setError(null);
      const res = await orderService.getOrders(params);
      setOrders(res.orders);
      setPagination(res.pagination);
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Unable to load orders from database';
      setError(msg);
      toast.error('Unable to load orders', { description: msg });
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchOrders();
  }, [fetchOrders]);

  const addOrder = useCallback(async (data: CreateOrderInput): Promise<Order> => {
    try {
      setLoading(true);
      const newOrder = await orderService.createOrder(data);
      setOrders((prev) => [newOrder, ...prev]);
      toast.success(`Order created: ${newOrder.orderNumber}`);
      return newOrder;
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Unable to create order';
      toast.error('Failed to create order', { description: msg });
      throw err;
    } finally {
      setLoading(false);
    }
  }, []);

  const updateOrder = useCallback(async (id: string, data: UpdateOrderInput): Promise<Order> => {
    try {
      const updated = await orderService.updateOrder(id, data);
      setOrders((prev) => prev.map((o) => (o.id === id ? updated : o)));
      return updated;
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Unable to update order';
      toast.error('Failed to update order', { description: msg });
      throw err;
    }
  }, []);

  const updateOrderStatus = useCallback(async (id: string, status: OrderStatus, cancellationReason?: string): Promise<Order> => {
    try {
      const updated = await orderService.updateOrderStatus(id, status, cancellationReason);
      setOrders((prev) => prev.map((o) => (o.id === id ? updated : o)));
      toast.success(`Order ${updated.orderNumber} status updated to ${status}`);
      return updated;
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Unable to update order status';
      toast.error('Failed to update status', { description: msg });
      throw err;
    }
  }, []);

  const deleteOrder = useCallback(async (id: string): Promise<void> => {
    try {
      await orderService.deleteOrder(id);
      setOrders((prev) => prev.filter((o) => o.id !== id));
      toast.success('Order deleted');
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Unable to delete order';
      toast.error('Failed to delete order', { description: msg });
      throw err;
    }
  }, []);

  const duplicateOrder = useCallback(async (id: string): Promise<Order | undefined> => {
    const orig = orders.find((o) => o.id === id);
    if (!orig) return undefined;

    const dupInput: CreateOrderInput = {
      customerId: orig.customerId,
      categoryId: orig.categoryId,
      bookingDate: new Date().toISOString().split('T')[0],
      deliveryDate: orig.deliveryDate,
      priority: orig.priority,
      status: 'Pending',
      totalAmount: orig.totalAmount,
      advancePaid: 0,
      discount: orig.discount,
      measurements: orig.measurements,
      notes: orig.specialInstructions || orig.designNotes,
      fabricColor: orig.fabricColor,
      fabricType: orig.fabricType,
      collarStyle: orig.collarStyle,
      pocketStyle: orig.pocketStyle,
      designNotes: orig.designNotes,
      specialInstructions: orig.specialInstructions,
      otherInstructions: orig.otherInstructions,
    };

    return addOrder(dupInput);
  }, [orders, addOrder]);

  const assignWorkerToOrder = useCallback(async (orderId: string, worker: Worker, allowReassign = true): Promise<void> => {
    try {
      await assignmentService.assignWorker(orderId, worker.id, allowReassign);
      await fetchOrders();
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Failed to assign worker';
      toast.error('Assignment error', { description: msg });
      throw err;
    }
  }, [fetchOrders]);

  const unassignWorkerFromOrder = useCallback(async (orderId: string): Promise<void> => {
    try {
      await assignmentService.unassignWorker(orderId);
      await fetchOrders();
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Failed to unassign worker';
      toast.error('Unassign error', { description: msg });
      throw err;
    }
  }, [fetchOrders]);

  const addPaymentToOrder = useCallback(async (input: CreatePaymentInput): Promise<void> => {
    try {
      await paymentService.createPayment(input);
      await fetchOrders();
      toast.success(`Payment of Rs ${input.amount.toLocaleString()} recorded successfully`);
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Failed to record payment';
      toast.error('Payment Error', { description: msg });
      throw err;
    }
  }, [fetchOrders]);

  const deletePaymentFromOrder = useCallback(async (paymentId: string): Promise<void> => {
    try {
      await paymentService.deletePayment(paymentId);
      await fetchOrders();
      toast.success('Payment record deleted');
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Failed to delete payment';
      toast.error('Delete Payment Error', { description: msg });
      throw err;
    }
  }, [fetchOrders]);

  // Receipt Methods
  const generateCustomerReceipt = useCallback(async (orderId: string): Promise<Receipt> => {
    try {
      const receipt = await receiptService.generateCustomerReceipt(orderId);
      return receipt;
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Failed to generate customer receipt';
      toast.error('Receipt Error', { description: msg });
      throw err;
    }
  }, []);

  const generateWorkerReceipt = useCallback(async (orderId: string): Promise<Receipt> => {
    try {
      const receipt = await receiptService.generateWorkerReceipt(orderId);
      return receipt;
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Failed to generate worker receipt';
      toast.error('Receipt Error', { description: msg });
      throw err;
    }
  }, []);

  const getReceipt = useCallback(async (receiptId: string): Promise<Receipt> => {
    try {
      return await receiptService.getReceipt(receiptId);
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Failed to load receipt';
      toast.error('Receipt Error', { description: msg });
      throw err;
    }
  }, []);

  const getOrderReceipts = useCallback(async (orderId: string): Promise<Receipt[]> => {
    try {
      return await receiptService.getOrderReceipts(orderId);
    } catch {
      return [];
    }
  }, []);

  const logTimelineEvent = useCallback((orderId: string, title: string, description?: string) => {
    const now = new Date().toISOString().split('T')[0];
    const timeStr = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });

    setOrders((prev) =>
      prev.map((o) => {
        if (o.id !== orderId) return o;
        const newTimeline: TimelineEvent = {
          id: `t-log-${Math.random().toString(36).substring(2, 8)}`,
          title,
          timestamp: `${now} — ${timeStr}`,
          description,
        };
        return {
          ...o,
          timeline: [...(o.timeline || []), newTimeline],
        };
      })
    );
  }, []);

  const getOrderById = useCallback((id: string) => orders.find((o) => o.id === id), [orders]);
  const getOrdersByCustomerId = useCallback((cid: string) => orders.filter((o) => o.customerId === cid), [orders]);
  const getOrdersByWorkerId = useCallback((wid: string) => orders.filter((o) => o.workerId === wid), [orders]);

  const getCustomerStats = useCallback((cid: string) => {
    const co = orders.filter((o) => o.customerId === cid);
    return {
      totalOrders: co.length,
      pendingOrders: co.filter((o) => o.status === 'Pending' || o.status === 'In Progress').length,
      outstandingBalance: co.reduce((s, o) => s + Math.max(0, o.totalAmount - o.advancePaid - o.discount), 0),
    };
  }, [orders]);

  return (
    <OrdersContext.Provider
      value={{
        orders,
        loading,
        error,
        pagination,
        fetchOrders,
        addOrder,
        updateOrder,
        updateOrderStatus,
        deleteOrder,
        duplicateOrder,
        getOrderById,
        getOrdersByCustomerId,
        getOrdersByWorkerId,
        getCustomerStats,
        assignWorkerToOrder,
        unassignWorkerFromOrder,
        addPaymentToOrder,
        deletePaymentFromOrder,
        generateCustomerReceipt,
        generateWorkerReceipt,
        getReceipt,
        getOrderReceipts,
        logTimelineEvent,
      }}
    >
      {children}
    </OrdersContext.Provider>
  );
}
