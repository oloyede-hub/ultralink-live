'use client';

import { getNavigationForRole } from '@/constants/navigation';
import { useAuthStore } from '@/features/auth/store/auth.store';
import { getWorkspaceRole } from '../workspace-role';

export function useWorkspaceNavigation() {
  const userId = useAuthStore((state) => state.user?.id);
  const workspace = useAuthStore((state) => state.currentWorkspace);
  const member = useAuthStore((state) => state.currentMember);
  return getNavigationForRole(getWorkspaceRole(userId, workspace, member));
}
