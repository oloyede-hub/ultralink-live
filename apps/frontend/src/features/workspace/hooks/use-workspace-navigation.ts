'use client';

import { getNavigationForRole, platformNavigation } from '@/constants/navigation';
import { useAuthStore } from '@/features/auth/store/auth.store';
import { getWorkspaceRole } from '../workspace-role';

export function useWorkspaceNavigation() {
  const globalRole = useAuthStore((state) => state.user?.role);
  const userId = useAuthStore((state) => state.user?.id);
  const workspace = useAuthStore((state) => state.currentWorkspace);
  const member = useAuthStore((state) => state.currentMember);
  if (globalRole === 'SUPER_ADMIN') return platformNavigation;
  return getNavigationForRole(getWorkspaceRole(userId, workspace, member));
}
