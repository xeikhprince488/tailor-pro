// ── Auth ─────────────────────────────────────────────────────────────────────
export interface User { id: string; username: string; displayName: string; role: string; avatar?: string; }
export interface AuthState { user: User | null; isAuthenticated: boolean; }

// ── Categories (Module 2) ─────────────────────────────────────────────────────
export type CategoryStatus = 'Active' | 'Inactive';
export type FieldType = 'text' | 'number' | 'textarea' | 'dropdown' | 'checkbox' | 'radio' | 'date';

export interface FieldOption { id: string; label: string; value: string; }
export interface MeasurementField {
  id: string; label: string; type: FieldType; placeholder: string;
  required: boolean; defaultValue: string; sortOrder: number; options: FieldOption[];
}
export interface Category {
  id: string; name: string; description: string; status: CategoryStatus;
  createdAt: string; measurementFields: MeasurementField[]; parentId?: string | null;
}

// ── Customers (Module 3) ──────────────────────────────────────────────────────
export interface Customer {
  id: string;
  name: string;
  phone: string;
  alternativePhone?: string;
  email?: string;
  address: string;
  city: string;
  reference?: string;
  notes?: string;
  createdAt: string;
  lastVisit: string;
}

// ── Orders (Module 3) ─────────────────────────────────────────────────────────
export type OrderStatus = 'Pending' | 'In Progress' | 'Ready' | 'Delivered' | 'Cancelled';
export type OrderPriority = 'Normal' | 'Urgent' | 'Express';

export interface Order {
  id: string;
  orderNumber: string;
  customerId: string;
  customerName: string;
  customerPhone: string;
  categoryId: string;
  categoryName: string;
  measurements: Record<string, string | number | boolean>;
  bookingDate: string;
  deliveryDate: string;
  priority: OrderPriority;
  status: OrderStatus;
  totalAmount: number;
  advancePaid: number;
  discount: number;
  designNotes?: string;
  referenceInstructions?: string;
  specialInstructions?: string;
  fabricColor?: string;
  fabricType?: string;
  createdAt: string;
  updatedAt: string;
}

// ── Dashboard ─────────────────────────────────────────────────────────────────
export interface DashboardStats {
  totalCustomers: number; pendingOrders: number; completedOrders: number; todaysOrders: number;
}
export interface ActivityItem {
  id: string; type: 'order_created'|'order_completed'|'order_delivered'|'customer_added';
  title: string; description: string; time: string; icon: string;
}
export interface WeeklyOrderData { day: string; orders: number; }
export interface MonthlyRevenueData { month: string; revenue: number; }
