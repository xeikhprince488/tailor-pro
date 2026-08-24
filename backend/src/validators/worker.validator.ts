import { z } from 'zod';

export const createWorkerSchema = z.object({
  name: z.string().min(1, 'Worker name is required').max(100),
  phone: z.string().min(1, 'Phone number is required').max(30),
  status: z.enum(['Active', 'Inactive']).default('Active'),
  notes: z.string().optional(),
});

export const updateWorkerSchema = createWorkerSchema.partial();
