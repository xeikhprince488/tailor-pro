import { z } from 'zod';

export const createCategorySchema = z.object({
  name: z.string().min(1, 'Category name is required').max(100),
  description: z.string().optional(),
  status: z.enum(['Active', 'Inactive']).default('Active'),
  parentId: z.string().optional().nullable(),
});

export const updateCategorySchema = createCategorySchema.partial();
