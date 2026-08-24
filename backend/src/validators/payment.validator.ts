import { z } from 'zod';

export const createPaymentSchema = z.object({
  orderId: z.string().min(1, 'Order ID is required'),
  amount: z.number({ required_error: 'Payment amount is required' }).positive('Payment amount must be positive and greater than zero'),
  paymentType: z.enum(['ADVANCE', 'PARTIAL', 'FINAL', 'CASH', 'BANK_TRANSFER', 'OTHER']).default('CASH'),
  paymentDate: z.string().optional(),
  notes: z.string().optional(),
});
