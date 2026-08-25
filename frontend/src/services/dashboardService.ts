import { apiClient } from './apiClient';
import type { DashboardResponseData } from '@/types';

export const dashboardService = {
  async getDashboardData(): Promise<DashboardResponseData> {
    const res = await apiClient.get<DashboardResponseData>('/dashboard');
    if (!res.data) throw new Error(res.message || 'Failed to fetch dashboard data');
    return res.data;
  },
};
