import { WORKSPACE_ROLE } from '@/constants/app';
import { z } from 'zod';

export const inviteMemberSchema = z.object({
  email: z.email('Invalid email address').trim().toLowerCase(),
  role: z.enum([WORKSPACE_ROLE.OPERATOR, WORKSPACE_ROLE.EXPERT, WORKSPACE_ROLE.MANAGER], {
    message: 'Invalid role',
  }),
});

export type InviteMemberSchema = z.infer<typeof inviteMemberSchema>;
