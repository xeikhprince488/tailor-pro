import { apiClient } from './apiClient';
import type { ShopSettings } from '@/types';

export const settingsService = {
  async getSettings(): Promise<ShopSettings> {
    const res = await apiClient.get<ShopSettings>('/settings');
    if (!res.data) throw new Error(res.message || 'Failed to fetch settings');
    return res.data;
  },

  async updateSettings(data: Partial<ShopSettings>): Promise<ShopSettings> {
    const res = await apiClient.patch<ShopSettings>('/settings', data);
    if (!res.data) throw new Error(res.message || 'Failed to save settings');
    return res.data;
  },

  async resetSettings(): Promise<ShopSettings> {
    const res = await apiClient.post<ShopSettings>('/settings/reset');
    if (!res.data) throw new Error(res.message || 'Failed to reset settings');
    return res.data;
  },
};
