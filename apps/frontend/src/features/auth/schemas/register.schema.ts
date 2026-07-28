import { z } from 'zod';

export const registerSchema = z.object({
  firstName: z.string().trim().min(2),
  lastName: z.string().trim().min(2),
  email: z.email().trim().toLowerCase(),
  password: z.string().min(8),
});

export type RegisterSchema = z.infer<typeof registerSchema>;
