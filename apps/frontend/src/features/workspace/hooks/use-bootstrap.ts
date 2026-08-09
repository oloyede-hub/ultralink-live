'use client';

import { useCallback } from 'react';

import { useAuthStore } from '@/features/auth/store/auth.store';
import { workspaceApi } from '@/features/workspace/api/workspace.api';
import { profileApi } from '@/features/profile/api/profile.api';
import { ONBOARDING_STEP } from '@/constants/app';

export type BootstrapResult =
  ONBOARDING_STEP.READY | ONBOARDING_STEP.NO_WORKSPACE | ONBOARDING_STEP.PROFILE_INCOMPLETE;

export function useBootstrap() {
  const setWorkspace = useAuthStore((s) => s.setWorkspace);
  const setMember = useAuthStore((s) => s.setMember);
  const setProfile = useAuthStore((s) => s.setProfile);

  const bootstrap = useCallback(async (): Promise<BootstrapResult> => {
    const { data: workspace } = await workspaceApi.getMine();

    if (!workspace) {
      return ONBOARDING_STEP.NO_WORKSPACE;
    }

    setWorkspace(workspace.workspace);
    setMember(workspace.member);

    const { data: profile } = await profileApi.getProfile();

    setProfile(profile);

    if (!profile.profileCompleted) {
      return ONBOARDING_STEP.PROFILE_INCOMPLETE;
    }

    return ONBOARDING_STEP.READY;
  }, [setWorkspace, setMember, setProfile]);

  return {
    bootstrap,
  };
}
