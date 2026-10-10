'use client';

import { useCallback } from 'react';

import { useAuthStore } from '@/features/auth/store/auth.store';
import { authApi } from '@/features/auth/api/auth.api';
import { workspaceApi } from '@/features/workspace/api/workspace.api';
import { profileApi } from '@/features/profile/api/profile.api';
import { ONBOARDING_STEP } from '@/constants/app';

export type BootstrapResult =
  ONBOARDING_STEP.READY | ONBOARDING_STEP.NO_WORKSPACE | ONBOARDING_STEP.PROFILE_INCOMPLETE;

export function useBootstrap() {
  const setUser = useAuthStore((s) => s.setUser);
  const setCurrentWorkspace = useAuthStore((s) => s.setCurrentWorkspace);
  const setMember = useAuthStore((s) => s.setMember);
  const setProfile = useAuthStore((s) => s.setProfile);

  const bootstrap = useCallback(async (): Promise<BootstrapResult> => {
    const user = await authApi.getCurrentUser();
    setUser(user);
    const { data: profile } = await profileApi.getProfile();
    setProfile(profile);
    setUser({ ...user, avatarUrl: profile.avatarUrl });
    if (user.role === 'SUPER_ADMIN') return ONBOARDING_STEP.READY;
    const { data: workspace } = await workspaceApi.getMine();

    if (!workspace) {
      return ONBOARDING_STEP.NO_WORKSPACE;
    }

    setCurrentWorkspace(workspace.workspace, workspace.member);
    setMember(workspace.member);

    if (!profile.profileCompleted) {
      return ONBOARDING_STEP.PROFILE_INCOMPLETE;
    }

    return ONBOARDING_STEP.READY;
  }, [setUser, setCurrentWorkspace, setMember, setProfile]);

  return {
    bootstrap,
  };
}
