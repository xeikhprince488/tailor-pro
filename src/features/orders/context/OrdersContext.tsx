import { createContext, useContext, useState, useMemo, type ReactNode } from 'react';
import { nanoid } from 'nanoid';
import { mockOrders } from '@/mocks/orders';
import type { Order, OrderStatus, OrderPriority } from '@/types';

interface OrdersContextValue {
  orders: Order[];
  addOrder: (data: Omit<Order, 'id' | 'orderNumber' | 'createdAt' | 'updatedAt'>) => Order;
  updateOrder: (id: string, data: Partial<Order>) => void;
  deleteOrder: (id: string) => void;
  duplicateOrder: (id: string) => Order | undefined;
  getOrderById: (id: string) => Order | undefined;
  getOrdersByCustomerId: (customerId: string) => Order[];
  getCustomerStats: (customerId: string) => { totalOrders: number; pendingOrders: number; outstandingBalance: number };
}

const OrdersContext = createContext<OrdersContextValue | null>(null);
export function useOrdersContext() {
  const ctx = useContext(OrdersContext);
  if (!ctx) throw new Error('useOrdersContext must be inside OrdersProvider');
  return ctx;
}

let orderSeq = 101;

export function OrdersProvider({ children }: { children: ReactNode }) {
  const [orders, setOrders] = useState<Order[]>(mockOrders);

  const addOrder = (data: Omit<Order, 'id' | 'orderNumber' | 'createdAt' | 'updatedAt'>): Order => {
    const now = new Date().toISOString().split('T')[0];
    const num = String(orderSeq++).padStart(4, '0');
    const order: Order = {
      ...data, id: `ord-${nanoid(6)}`,
      orderNumber: `ORD-2024-${num}`, createdAt: now, updatedAt: now,
    };
    setOrders((prev) => [order, ...prev]);
    return order;
  };

  const updateOrder = (id: string, data: Partial<Order>) => {
    setOrders((prev) => prev.map((o) => (o.id === id ? { ...o, ...data, updatedAt: new Date().toISOString().split('T')[0] } : o)));
  };

  const deleteOrder = (id: string) => setOrders((prev) => prev.filter((o) => o.id !== id));

  const duplicateOrder = (id: string): Order | undefined => {
    const orig = orders.find((o) => o.id === id);
    if (!orig) return;
    const now = new Date().toISOString().split('T')[0];
    const num = String(orderSeq++).padStart(4, '0');
    const dup: Order = { ...orig, id: `ord-${nanoid(6)}`, orderNumber: `ORD-2024-${num}`, status: 'Pending', createdAt: now, updatedAt: now };
    setOrders((prev) => [dup, ...prev]);
    return dup;
  };

  const getOrderById = (id: string) => orders.find((o) => o.id === id);
  const getOrdersByCustomerId = (cid: string) => orders.filter((o) => o.customerId === cid);

  const getCustomerStats = (cid: string) => {
    const co = orders.filter((o) => o.customerId === cid);
    return {
      totalOrders: co.length,
      pendingOrders: co.filter((o) => o.status === 'Pending' || o.status === 'In Progress').length,
      outstandingBalance: co.reduce((s, o) => s + Math.max(0, o.totalAmount - o.advancePaid - o.discount), 0),
    };
  };

  return (
    <OrdersContext.Provider value={{ orders, addOrder, updateOrder, deleteOrder, duplicateOrder, getOrderById, getOrdersByCustomerId, getCustomerStats }}>
      {children}
    </OrdersContext.Provider>
  );
}
