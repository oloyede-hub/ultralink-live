import { WORKSPACE_ROLE } from '@/constants/app';

export type MemberRole =
  WORKSPACE_ROLE.OWNER | WORKSPACE_ROLE.MANAGER | WORKSPACE_ROLE.OPERATOR | WORKSPACE_ROLE.EXPERT;

const memberRoles: readonly string[] = ['OWNER', 'MANAGER', 'OPERATOR', 'EXPERT'];

export function getWorkspaceRole(
  userId: string | undefined,
  workspace: { id: string; ownerId?: string | null } | null | undefined,
  member: { role: string } | null | undefined,
): MemberRole | undefined {
  if (!userId || !workspace || !member) return undefined;
  if (workspace.ownerId === userId) return WORKSPACE_ROLE.OWNER;
  return memberRoles.includes(member.role) ? (member.role as MemberRole) : undefined;
}
