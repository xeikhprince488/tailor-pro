import { z } from 'zod';

export const orderSchema = z.object({
  customerId: z.string().min(1, 'Customer required'),
  categoryId: z.string().min(1, 'Category required'),
  deliveryDate: z.string().min(1, 'Delivery date required'),
  priority: z.enum(['Normal', 'Urgent', 'Express']),
  totalAmount: z.coerce.number().min(1, 'Amount required'),
  advancePaid: z.coerce.number().min(0),
  discount: z.coerce.number().min(0),
  fabricColor: z.string().optional().or(z.literal('')),
  fabricType: z.string().optional().or(z.literal('')),
  designNotes: z.string().max(500).optional().or(z.literal('')),
  referenceInstructions: z.string().max(500).optional().or(z.literal('')),
  specialInstructions: z.string().max(500).optional().or(z.literal('')),
});

export type OrderFormData = z.infer<typeof orderSchema>;
