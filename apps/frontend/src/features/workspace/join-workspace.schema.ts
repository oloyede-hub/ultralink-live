import { z } from 'zod';

export const joinWorkspaceSchema = z.object({
  code: z.string().min(6, 'Invitation code is required'),
});

export type JoinWorkspaceSchema = z.infer<typeof joinWorkspaceSchema>;
