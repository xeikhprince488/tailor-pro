import { apiClient } from './apiClient';
import type { UserResponse, AuthSession, SetupStatusResponse } from '@/types';

export const authService = {
  async getSetupStatus(): Promise<SetupStatusResponse> {
    const res = await apiClient.get<SetupStatusResponse>('/auth/setup-status');
    if (!res.data) throw new Error(res.message || 'Failed to fetch setup status');
    return res.data;
  },

  async createInitialAdmin(data: { name: string; username: string; password: string }): Promise<AuthSession> {
    const res = await apiClient.post<AuthSession>('/auth/setup-admin', data);
    if (!res.data) throw new Error(res.message || 'Failed to create administrator account');
    return res.data;
  },

  async login(username: string, password: string): Promise<AuthSession> {
    const res = await apiClient.post<AuthSession>('/auth/login', { username, password });
    if (!res.data) throw new Error(res.message || 'Login failed');
    return res.data;
  },

  async getCurrentUser(): Promise<UserResponse> {
    const res = await apiClient.get<UserResponse>('/auth/me');
    if (!res.data) throw new Error(res.message || 'Failed to get current user session');
    return res.data;
  },

  async logout(): Promise<void> {
    await apiClient.post('/auth/logout').catch(() => {});
  },
};
