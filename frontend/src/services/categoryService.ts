import { apiClient } from './apiClient';

export type CategoryStatus = 'Active' | 'Inactive';

export interface MeasurementApiRecord {
  id: string;
  categoryId: string;
  name: string;
  valueType: 'NUMBER' | 'TEXT' | 'OPTION';
  unit?: string | null;
  required: boolean;
  imagePath?: string | null;
  sortOrder: number;
  options?: string | null;
  createdAt: string;
  updatedAt: string;
  deletedAt?: string | null;
}

export interface CategoryApiRecord {
  id: string;
  name: string;
  description?: string | null;
  status: CategoryStatus;
  createdAt: string;
  updatedAt: string;
  deletedAt?: string | null;
  measurements?: MeasurementApiRecord[];
}

export interface CreateCategoryInput {
  name: string;
  description?: string;
  status?: CategoryStatus;
}

export type UpdateCategoryInput = Partial<CreateCategoryInput>;

export interface GetCategoriesParams {
  search?: string;
  sortBy?: string;
  status?: string;
}

export const categoryService = {
  getCategories: async (params?: GetCategoriesParams): Promise<CategoryApiRecord[]> => {
    const query = new URLSearchParams();
    if (params?.search) query.append('search', params.search);
    if (params?.sortBy) query.append('sortBy', params.sortBy);
    if (params?.status) query.append('status', params.status);

    const endpoint = `/categories${query.toString() ? `?${query.toString()}` : ''}`;
    const res = await apiClient.get<CategoryApiRecord[]>(endpoint);
    return res.data || [];
  },

  getCategoryById: async (id: string): Promise<CategoryApiRecord | null> => {
    const res = await apiClient.get<CategoryApiRecord>(`/categories/${id}`);
    return res.data || null;
  },

  createCategory: async (data: CreateCategoryInput): Promise<CategoryApiRecord> => {
    const res = await apiClient.post<CategoryApiRecord>('/categories', data);
    if (!res.data) throw new Error(res.message || 'Failed to create category');
    return res.data;
  },

  updateCategory: async (id: string, data: UpdateCategoryInput): Promise<CategoryApiRecord> => {
    const res = await apiClient.put<CategoryApiRecord>(`/categories/${id}`, data);
    if (!res.data) throw new Error(res.message || 'Failed to update category');
    return res.data;
  },

  deleteCategory: async (id: string): Promise<void> => {
    await apiClient.delete(`/categories/${id}`);
  },
};
