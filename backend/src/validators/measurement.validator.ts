import { z } from 'zod';

export const createMeasurementSchema = z.object({
  categoryId: z.string().min(1, 'Category ID is required'),
  name: z.string().min(1, 'Measurement name is required'),
  valueType: z.enum(['NUMBER', 'TEXT', 'OPTION']).default('NUMBER'),
  unit: z.string().default('inches'),
  required: z.boolean().default(true),
  imagePath: z.string().optional().nullable(),
  imageBase64: z.string().optional().nullable(),
  sortOrder: z.number().int().default(1),
  options: z.string().optional().nullable(),
});

export const updateMeasurementSchema = createMeasurementSchema.partial();
