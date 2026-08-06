import { useMutation, useQueryClient } from '@tanstack/react-query';

import { profileApi } from '../api/profile.api';
import { profileKeys } from './profile.keys';

import type { UpdatePreferencesPayload } from '../types';

export function useUpdatePreferences() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (payload: UpdatePreferencesPayload) => {
      const { data } = await profileApi.updatePreferences(payload);

      return data;
    },

    onSuccess: (profile) => {
      queryClient.setQueryData(profileKeys.all, profile);
    },
  });
}
