import { type WeeklyOrderData, type MonthlyRevenueData } from '@/types';

export interface CategoryPieData {
  name: string;
  value: number;
  color: string;
}

export const weeklyOrdersData: WeeklyOrderData[] = [
  { day: 'Mon', orders: 4 },
  { day: 'Tue', orders: 7 },
  { day: 'Wed', orders: 5 },
  { day: 'Thu', orders: 9 },
  { day: 'Fri', orders: 6 },
  { day: 'Sat', orders: 11 },
  { day: 'Sun', orders: 3 },
];

export const monthlyRevenueData: MonthlyRevenueData[] = [
  { month: 'Jan', revenue: 85000 },
  { month: 'Feb', revenue: 92000 },
  { month: 'Mar', revenue: 78000 },
  { month: 'Apr', revenue: 105000 },
  { month: 'May', revenue: 118000 },
  { month: 'Jun', revenue: 134000 },
  { month: 'Jul', revenue: 145000 },
  { month: 'Aug', revenue: 128000 },
  { month: 'Sep', revenue: 155000 },
  { month: 'Oct', revenue: 142000 },
  { month: 'Nov', revenue: 168000 },
  { month: 'Dec', revenue: 195000 },
];

export const categoryPieData: CategoryPieData[] = [
  { name: 'Suit',          value: 38, color: '#0D3791' },
  { name: 'Shalwar Kameez',value: 30, color: '#2563EB' },
  { name: 'Sherwani',      value: 20, color: '#60a5fa' },
  { name: 'Pant',          value: 12, color: '#93c5fd' },
];
