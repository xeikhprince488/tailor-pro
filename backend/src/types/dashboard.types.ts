export interface DashboardSummary {
  totalCustomers: number;
  pendingOrders: number;
  completedOrders: number;
  todaysOrders: number;
}

export interface WeeklyOrderData {
  day: string;
  orders: number;
}

export interface MonthlyRevenueData {
  month: string;
  revenue: number;
}

export interface CategoryOrderData {
  name: string;
  orders: number;
  percentage: number;
  color: string;
}

export interface BusinessSummaryData {
  totalOrders: number;
  completionRate: number;
  avgOrderValue: number;
  topCategory: string;
  totalRevenue: number;
  newThisMonth: number;
}

export interface DashboardResponseData {
  summary: DashboardSummary;
  weeklyOrders: WeeklyOrderData[];
  monthlyRevenue: MonthlyRevenueData[];
  ordersByCategory: CategoryOrderData[];
  businessSummary: BusinessSummaryData;
}
