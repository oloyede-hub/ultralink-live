import { useMutation, useQueryClient } from '@tanstack/react-query';

import { profileApi } from '../api/profile.api';
import { profileKeys } from './profile.keys';
import { useAuthStore } from '@/features/auth/store/auth.store';

import type { CompleteProfilePayload } from '../types';

export function useCompleteProfile() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (payload: CompleteProfilePayload) => {
      const { data } = await profileApi.completeProfile(payload);

      return data;
    },

    onSuccess: (profile) => {
      queryClient.setQueryData(profileKeys.user(profile.id), profile);
      const auth = useAuthStore.getState();
      if (auth.user?.id !== profile.id) return;
      auth.setProfile(profile);
      if (auth.user?.id === profile.id)
        auth.setUser({
          ...auth.user,
          firstName: profile.firstName,
          lastName: profile.lastName,
          avatarUrl: profile.avatarUrl,
        });
    },
  });
}
