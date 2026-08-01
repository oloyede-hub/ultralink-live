import { z } from 'zod';

export const createWorkspaceSchema = z.object({
  name: z.string().trim().min(3, 'Workspace name must be at least 3 characters').max(100),
  slug: z
    .string()
    .trim()
    .min(3, 'Slug must be at least 3 characters')
    .max(50, 'Slug must be at most 50 characters')
    .regex(/^[a-z0-9-]+$/, 'Slug may only contain lowercase letters, numbers and hyphens.')
    .optional()
    .or(z.literal('')),
  description: z.string().trim().max(255).optional().or(z.literal('')),
  logoUrl: z.string().trim().max(255).optional().or(z.literal('')),
});

export type CreateWorkspaceDto = z.infer<typeof createWorkspaceSchema>;
