import { z } from 'zod';

export const assignWorkerSchema = z.object({
  orderId: z.string().min(1, 'Order ID is required'),
  workerId: z.string().min(1, 'Worker ID is required'),
  allowReassign: z.boolean().optional().default(false),
});

export const reassignWorkerSchema = z.object({
  orderId: z.string().min(1, 'Order ID is required'),
  workerId: z.string().min(1, 'Worker ID is required'),
});
