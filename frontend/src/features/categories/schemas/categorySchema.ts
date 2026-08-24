import { z } from 'zod';

export const categorySchema = z.object({
  name: z.string().min(1, 'Category name is required').max(60, 'Max 60 characters'),
  description: z.string().max(200, 'Max 200 characters').optional().or(z.literal('')),
  status: z.enum(['Active', 'Inactive']),
});

export type CategoryFormData = z.infer<typeof categorySchema>;

export const measurementFieldSchema = z.object({
  label: z.string().min(1, 'Field label is required').max(50, 'Max 50 characters'),
  type: z.enum(['text', 'number', 'textarea', 'dropdown', 'checkbox', 'radio', 'date']),
  placeholder: z.string().max(100).optional().or(z.literal('')),
  required: z.boolean(),
  defaultValue: z.string().optional().or(z.literal('')),
});

export type MeasurementFieldFormData = z.infer<typeof measurementFieldSchema>;
