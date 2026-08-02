import { z } from 'zod';

export const customerSchema = z.object({
  name: z.string().min(2, 'Name must be at least 2 characters').max(80),
  phone: z.string().min(10, 'Enter a valid phone number').max(15).regex(/^0[0-9]+$/, 'Must start with 0'),
  alternativePhone: z.string().optional().or(z.literal('')),
  email: z.string().email('Invalid email').optional().or(z.literal('')),
  address: z.string().min(5, 'Address required').max(200),
  city: z.string().min(2, 'City required').max(60),
  reference: z.string().optional().or(z.literal('')),
  notes: z.string().max(500).optional().or(z.literal('')),
});

export type CustomerFormData = z.infer<typeof customerSchema>;
