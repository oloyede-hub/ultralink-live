import { z } from 'zod';

export const completeProfileSchema = z.object({
  professionalTitle: z.string().trim().max(100).optional(),
  profession: z.string().trim().min(1, 'Profession is required'),
  specialty: z.string().trim().min(1, 'Specialty is required'),
  licenseNumber: z.string().trim().optional(),
  hospital: z.string().trim().min(1, 'Hospital is required'),
  department: z.string().trim().min(1, 'Department is required'),
  country: z.string().trim().min(1, 'Country is required'),
  timezone: z.string().trim().min(1, 'Timezone is required'),
  avatarUrl: z.string().optional(),
  // Preferences
  emailNotifications: z.boolean(),
  desktopNotifications: z.boolean(),
  darkMode: z.boolean(),
});

export type CompleteProfileSchema = z.infer<typeof completeProfileSchema>;
