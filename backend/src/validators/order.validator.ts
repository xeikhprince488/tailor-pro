import { z } from 'zod';

export const createOrderSchema = z.object({
  customerId: z.string().min(1, 'Customer ID is required'),
  categoryId: z.string().min(1, 'Category ID is required'),
  bookingDate: z.string().min(1, 'Booking date is required'),
  deliveryDate: z.string().min(1, 'Delivery date is required'),
  priority: z.enum(['Normal', 'Urgent', 'Express']).default('Normal'),
  status: z.enum(['Pending', 'In Progress', 'Ready', 'Delivered', 'Cancelled']).default('Pending'),
  assignmentStatus: z.enum(['Unassigned', 'Assigned']).default('Unassigned'),
  totalAmount: z.number().positive('Total amount must be positive'),
  advancePaid: z.number().nonnegative().default(0),
  discount: z.number().nonnegative().default(0),
  measurements: z.record(z.string(), z.union([z.string(), z.number(), z.boolean()])),
  notes: z.string().optional(),
  fabricColor: z.string().optional(),
  fabricType: z.string().optional(),
  collarStyle: z.string().optional(),
  pocketStyle: z.string().optional(),
  designNotes: z.string().optional(),
  specialInstructions: z.string().optional(),
  otherInstructions: z.string().optional(),
  orderReferenceImage: z.string().optional(),
});

export const updateOrderSchema = createOrderSchema.partial().extend({
  cancellationReason: z.string().optional(),
});

export const updateOrderStatusSchema = z.object({
  status: z.enum(['Pending', 'In Progress', 'Ready', 'Delivered', 'Cancelled']),
  cancellationReason: z.string().optional(),
});
