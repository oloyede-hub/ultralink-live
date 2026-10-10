import { z } from 'zod';
import { passwordSchema } from '@/features/auth/schemas/password.schema';
export const personalProfileSchema = z.object({
  firstName: z.string().trim().min(1, 'First name is required').max(100),
  lastName: z.string().trim().min(1, 'Last name is required').max(100),
  phoneNumber: z
    .string()
    .trim()
    .max(30)
    .regex(/^$|^\+?[0-9 ()-]{7,30}$/, 'Enter a valid phone number'),
  professionalTitle: z.string().trim().max(100),
  location: z.string().trim().max(150),
  bio: z.string().trim().max(500),
});
export const professionalProfileSchema = z.object({
  professionalTitle: z.string().trim().max(100),
  profession: z.string().trim().max(100),
  specialty: z.string().trim().max(100),
  yearsExperience: z
    .string()
    .refine(
      (v) => v === '' || (/^\d+$/.test(v) && Number(v) <= 80),
      'Enter a whole number from 0 to 80',
    ),
  licenseNumber: z.string().trim().max(100),
  registrationAuthority: z.string().trim().max(150),
  country: z.string().trim().max(100),
  hospital: z.string().trim().max(150),
  department: z.string().trim().max(100),
  bio: z.string().trim().max(500),
});
export const changePasswordSchema = z
  .object({
    currentPassword: z.string().min(8).max(72),
    newPassword: passwordSchema,
    confirmPassword: z.string(),
  })
  .refine((value) => value.newPassword === value.confirmPassword, {
    path: ['confirmPassword'],
    message: 'Passwords must match',
  });
