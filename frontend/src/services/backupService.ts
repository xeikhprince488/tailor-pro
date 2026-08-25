import { apiClient } from './apiClient';
import type { BackupStatusInfo, BackupValidationResult, RestoreResult } from '@/types';

const API_BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000/api';

export const backupService = {
  async getStatus(): Promise<BackupStatusInfo> {
    const res = await apiClient.get<BackupStatusInfo>('/backup/status');
    if (!res.data) throw new Error(res.message || 'Failed to fetch backup status');
    return res.data;
  },

  async exportBackup(): Promise<void> {
    const response = await fetch(`${API_BASE_URL}/backup/export`, {
      method: 'POST',
    });

    if (!response.ok) {
      const errJson = await response.json().catch(() => ({ message: 'Failed to export backup' }));
      throw new Error(errJson.message || `Export failed with HTTP ${response.status}`);
    }

    const blob = await response.blob();
    const disposition = response.headers.get('content-disposition');
    let filename = `tailor-shop-backup-${new Date().toISOString().split('T')[0]}.zip`;

    if (disposition && disposition.includes('filename=')) {
      const match = disposition.match(/filename="?([^";]+)"?/);
      if (match && match[1]) {
        filename = match[1];
      }
    }

    // Trigger browser / electron download
    const url = window.URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    window.URL.revokeObjectURL(url);
  },

  async validateBackup(file: File): Promise<BackupValidationResult> {
    const formData = new FormData();
    formData.append('file', file);

    const response = await fetch(`${API_BASE_URL}/backup/validate`, {
      method: 'POST',
      body: formData,
    });

    const json = await response.json();
    if (!response.ok || !json.success) {
      throw new Error(json.message || 'Failed to validate backup file');
    }

    return json.data;
  },

  async restoreBackup(file: File): Promise<RestoreResult> {
    const formData = new FormData();
    formData.append('file', file);

    // Must include the auth token — route requires authenticate + requireRole('ADMIN')
    const token = localStorage.getItem('auth_token');
    const headers: Record<string, string> = {};
    if (token) headers['Authorization'] = `Bearer ${token}`;

    const response = await fetch(`${API_BASE_URL}/backup/restore`, {
      method: 'POST',
      headers,
      body: formData,
    });

    const json = await response.json();
    if (!response.ok || !json.success) {
      throw new Error(json.message || 'Failed to restore backup file');
    }

    return json.data;
  },
};
