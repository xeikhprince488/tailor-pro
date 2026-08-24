import { apiClient } from './apiClient';
import type { MeasurementApiRecord } from './categoryService';

export type MeasurementValueType = 'NUMBER' | 'TEXT' | 'OPTION';

export interface CreateMeasurementInput {
  categoryId: string;
  name: string;
  valueType?: MeasurementValueType;
  unit?: string;
  required?: boolean;
  imagePath?: string | null;
  imageBase64?: string | null;
  sortOrder?: number;
  options?: string | null;
}

export type UpdateMeasurementInput = Partial<Omit<CreateMeasurementInput, 'categoryId'>>;

export interface GetMeasurementsParams {
  categoryId?: string;
  search?: string;
  sortBy?: string;
}

export const measurementService = {
  getMeasurements: async (params?: GetMeasurementsParams): Promise<MeasurementApiRecord[]> => {
    const query = new URLSearchParams();
    if (params?.categoryId) query.append('categoryId', params.categoryId);
    if (params?.search) query.append('search', params.search);
    if (params?.sortBy) query.append('sortBy', params.sortBy);

    const endpoint = `/measurements${query.toString() ? `?${query.toString()}` : ''}`;
    const res = await apiClient.get<MeasurementApiRecord[]>(endpoint);
    return res.data || [];
  },

  getMeasurementsByCategory: async (categoryId: string): Promise<MeasurementApiRecord[]> => {
    const res = await apiClient.get<MeasurementApiRecord[]>(`/measurements/category/${categoryId}`);
    return res.data || [];
  },

  getMeasurementById: async (id: string): Promise<MeasurementApiRecord | null> => {
    const res = await apiClient.get<MeasurementApiRecord>(`/measurements/${id}`);
    return res.data || null;
  },

  createMeasurement: async (data: CreateMeasurementInput): Promise<MeasurementApiRecord> => {
    const res = await apiClient.post<MeasurementApiRecord>('/measurements', data);
    if (!res.data) throw new Error(res.message || 'Failed to create measurement');
    return res.data;
  },

  updateMeasurement: async (id: string, data: UpdateMeasurementInput): Promise<MeasurementApiRecord> => {
    const res = await apiClient.put<MeasurementApiRecord>(`/measurements/${id}`, data);
    if (!res.data) throw new Error(res.message || 'Failed to update measurement');
    return res.data;
  },

  deleteMeasurement: async (id: string): Promise<void> => {
    await apiClient.delete(`/measurements/${id}`);
  },
};
