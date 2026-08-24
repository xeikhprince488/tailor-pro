import { z } from 'zod';

export const updateSettingsSchema = z.object({
  key: z.string().min(1, 'Settings key is required'),
  value: z.string(),
  category: z.string().default('general'),
});
