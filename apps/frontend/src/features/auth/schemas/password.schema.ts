import { z } from 'zod';

export const PASSWORD_REQUIREMENTS =
  'Use 8-72 characters, including an uppercase letter, a lowercase letter, a number, and a special character (for example, !@#$%).';

export const passwordSchema = z
  .string()
  .min(8, 'Password must be at least 8 characters')
  .max(72, 'Password must be at most 72 characters')
  .regex(/[A-Z]/, 'Password must include an uppercase letter')
  .regex(/[a-z]/, 'Password must include a lowercase letter')
  .regex(/[0-9]/, 'Password must include a number')
  .regex(/[^a-zA-Z0-9\s]/, 'Password must include a special character (for example, !@#$%)');
