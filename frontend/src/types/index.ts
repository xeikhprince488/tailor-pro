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
  referenceImage?: string; // object URL (frontend-only)
}
export interface Category {
  id: string; name: string; description: string; status: CategoryStatus;
  createdAt: string; measurementFields: MeasurementField[]; parentId?: string | null;
}

// ── Customers (Module 3) ──────────────────────────────────────────────────────
export interface Customer {
  id: string;
  customerNumber: number;  // auto-incremented, display as CUS-XXXX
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

// ── Workers (Module 4) ────────────────────────────────────────────────────────
export type WorkerStatus = 'Active' | 'Inactive';

export interface Worker {
  id: string;
  workerId: string;       // e.g. WRK-0001
  workerNumber: number;   // 1, 2, 3...
  name: string;
  phone: string;
  notes?: string;
  status: WorkerStatus;
  createdAt: string;
}

// ── Payments & Statuses (Module 8) ────────────────────────────────────────────
export type PaymentStatus = 'UNPAID' | 'PARTIALLY_PAID' | 'PAID';
export type PaymentMethod = 'CASH' | 'BANK_TRANSFER' | 'OTHER' | 'ADVANCE' | 'PARTIAL' | 'FINAL';

export interface PaymentRecord {
  id: string;
  orderId: string;
  amount: number;
  paymentType: string;
  paymentDate: string;
  notes?: string;
  createdAt: string;
}

// ── Orders (Module 3, 7 & 8) ──────────────────────────────────────────────────
export type OrderStatus = 'Pending' | 'In Progress' | 'Ready' | 'Delivered' | 'Cancelled';
export type OrderPriority = 'Normal' | 'Urgent' | 'Express';
export type AssignmentStatus = 'Unassigned' | 'Assigned';

export interface TimelineEvent {
  id: string;
  title: string;
  timestamp: string;
  description?: string;
}

export interface Order {
  id: string;
  orderNumber: string;
  customerId: string;
  customerNumber: number;
  customerName: string;
  customerPhone: string;
  categoryId: string;
  categoryName: string;
  measurements: Record<string, string | number | boolean>;
  bookingDate: string;
  deliveryDate: string;
  priority: OrderPriority;
  status: OrderStatus;
  
  // Payment fields
  totalAmount: number;
  advancePaid: number;
  discount: number;
  remainingBalance: number;
  paymentStatus: PaymentStatus;

  designNotes?: string;
  referenceInstructions?: string;
  specialInstructions?: string;
  fabricColor?: string;
  fabricType?: string;
  collarStyle?: string;
  pocketStyle?: string;
  otherInstructions?: string;
  orderReferenceImage?: string;
  
  // Worker Assignment fields
  assignmentStatus: AssignmentStatus;
  workerId?: string;       // internal ID
  workerCode?: string;     // WRK-0001
  workerName?: string;
  assignedAt?: string;
  cancellationReason?: string;
  timeline?: TimelineEvent[];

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

// ── Receipts (Module 9) ───────────────────────────────────────────────────────
export type ReceiptType = 'CUSTOMER' | 'WORKER';

export interface ReceiptMeasurement {
  name: string;
  value: string;
  unit?: string;
}

export interface ReceiptPaymentSummary {
  totalAmount: number;
  advancePaid: number;
  discount: number;
  netTotal: number;
  remainingBalance: number;
  paymentStatus: string;
}

export interface ReceiptSnapshot {
  receiptType: ReceiptType;
  orderId: string;
  orderNumber: string;
  customerNumber: number;
  customerName: string;
  customerPhone?: string;
  categoryName: string;
  workerId?: string;
  workerName?: string;
  workerAssignmentId?: string;
  assignedAt?: string | Date;
  bookingDate: string;
  deliveryDate: string;
  priority: string;
  status: string;
  measurements: ReceiptMeasurement[];
  paymentSummary?: ReceiptPaymentSummary;
  paymentStatus?: string;
  designNotes?: string | null;
  specialInstructions?: string | null;
  notes?: string | null;
  shopInfo: {
    name: string;
    address: string;
    phone: string;
    city: string;
    logoUrl?: string | null;
  };
  generatedAt: string;
}

export interface Receipt {
  id: string;
  receiptNumber: string;
  receiptSeq: number;
  orderId: string;
  receiptType: ReceiptType;
  workerAssignmentId?: string | null;
  snapshot: ReceiptSnapshot;
  generatedAt: string;
  createdAt: string;
  updatedAt: string;
}

export type CustomerReceipt = Receipt & { receiptType: 'CUSTOMER' };
export type WorkerReceipt = Receipt & { receiptType: 'WORKER' };

export interface GenerateCustomerReceiptInput { orderId: string; }
export interface GenerateWorkerReceiptInput { orderId: string; }
export interface ReceiptListResponse { success: boolean; data: Receipt[]; }
export interface ApiResponse<T> { success: boolean; data: T; message?: string; }
export interface ApiError { success: false; message: string; code?: string; }

// ── Backup & Restore (Module 10) ──────────────────────────────────────────────
export interface BackupStats {
  customersCount: number;
  ordersCount: number;
  workersCount: number;
  categoriesCount: number;
  measurementsCount: number;
  paymentsCount: number;
  receiptsCount: number;
  assignmentsCount: number;
}

export interface BackupManifest {
  backupId: string;
  backupVersion: number;
  applicationVersion: string;
  schemaVersion: string;
  databaseVersion: string;
  createdAt: string;
  databaseFileName: string;
  assetCount: number;
  stats: BackupStats;
}

export interface BackupValidationResult {
  isValid: boolean;
  errorReason?: string;
  manifest?: BackupManifest;
  fileSize?: number;
  integrityCheckPassed?: boolean;
}

export interface RestoreResult {
  success: boolean;
  message: string;
  safetyBackupPath?: string;
  manifest?: BackupManifest;
}

export interface BackupStatusInfo {
  lastBackupDate: string | null;
  databaseSizeFormatted: string;
  assetsCount: number;
  isHealthy: boolean;
}


