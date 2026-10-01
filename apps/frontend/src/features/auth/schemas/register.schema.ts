import { z } from 'zod';
import { passwordSchema } from './password.schema';

export const registerSchema = z.object({
  firstName: z.string().trim().min(2),
  lastName: z.string().trim().min(2),
  email: z.email().trim().toLowerCase(),
  password: passwordSchema,
});

export type RegisterSchema = z.infer<typeof registerSchema>;
