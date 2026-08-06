import { useMutation, useQueryClient } from '@tanstack/react-query';

import { profileApi } from '../api/profile.api';
import { profileKeys } from './profile.keys';

import type { CompleteProfilePayload } from '../types';

export function useCompleteProfile() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (payload: CompleteProfilePayload) => {
      const { data } = await profileApi.completeProfile(payload);

      return data;
    },

    onSuccess: (profile) => {
      queryClient.setQueryData(profileKeys.all, profile);
    },
  });
}
