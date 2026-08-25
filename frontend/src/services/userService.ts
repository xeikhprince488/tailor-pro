import { apiClient } from './apiClient';
import type { UserResponse, UserRole } from '@/types';

export const userService = {
  async getAllUsers(): Promise<UserResponse[]> {
    const res = await apiClient.get<UserResponse[]>('/users');
    if (!res.data) throw new Error(res.message || 'Failed to fetch user list');
    return res.data;
  },

  async getUserById(id: string): Promise<UserResponse> {
    const res = await apiClient.get<UserResponse>(`/users/${id}`);
    if (!res.data) throw new Error(res.message || 'User not found');
    return res.data;
  },

  async createUser(data: {
    name: string;
    username: string;
    password: string;
    role?: UserRole;
    isActive?: boolean;
  }): Promise<UserResponse> {
    const res = await apiClient.post<UserResponse>('/users', data);
    if (!res.data) throw new Error(res.message || 'Failed to create user');
    return res.data;
  },

  async updateUser(
    id: string,
    data: { name?: string; username?: string; role?: UserRole; isActive?: boolean }
  ): Promise<UserResponse> {
    const res = await apiClient.patch<UserResponse>(`/users/${id}`, data);
    if (!res.data) throw new Error(res.message || 'Failed to update user');
    return res.data;
  },

  async changePassword(id: string, newPassword: string): Promise<UserResponse> {
    const res = await apiClient.post<UserResponse>(`/users/${id}/change-password`, { newPassword });
    if (!res.data) throw new Error(res.message || 'Failed to change user password');
    return res.data;
  },

  async deactivateUser(id: string): Promise<UserResponse> {
    const res = await apiClient.post<UserResponse>(`/users/${id}/deactivate`);
    if (!res.data) throw new Error(res.message || 'Failed to deactivate user');
    return res.data;
  },

  async activateUser(id: string): Promise<UserResponse> {
    const res = await apiClient.post<UserResponse>(`/users/${id}/activate`);
    if (!res.data) throw new Error(res.message || 'Failed to activate user');
    return res.data;
  },

  async deleteUser(id: string): Promise<UserResponse> {
    const res = await apiClient.delete<UserResponse>(`/users/${id}`);
    if (!res.data) throw new Error(res.message || 'Failed to delete user');
    return res.data;
  },
};
