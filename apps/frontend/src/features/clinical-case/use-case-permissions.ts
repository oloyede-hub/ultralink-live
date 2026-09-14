'use client';
import { useAuthStore } from '@/features/auth/store/auth.store';

export function useCasePermissions(workspaceOverride?: string) {
  const currentWorkspace = useAuthStore((state) => state.currentWorkspace);
  const currentMember = useAuthStore((state) => state.currentMember);
  const memberships = useAuthStore((state) => state.workspaces);
  const membership = memberships?.find((entry) => entry.workspace.id === workspaceOverride);
  const isCurrent = !workspaceOverride || workspaceOverride === currentWorkspace?.id;
  const workspace = isCurrent ? currentWorkspace : membership?.workspace;
  const member = isCurrent ? currentMember : membership?.member;
  const userId = useAuthStore((state) => state.user?.id);
  const canManage = Boolean(
    workspace &&
    userId &&
    (workspace.ownerId === userId || member?.role === 'OWNER' || member?.role === 'MANAGER'),
  );
  const canCreate = canManage || Boolean(workspace && userId && member?.role === 'OPERATOR');
  return {
    workspaceId: workspace?.id,
    canManage,
    canCreate,
    canRequestLiveExpert: canCreate,
    canSchedule: canCreate,
  };
}
