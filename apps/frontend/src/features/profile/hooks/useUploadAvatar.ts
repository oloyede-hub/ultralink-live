import { useMutation, useQueryClient } from '@tanstack/react-query';

import { profileApi } from '../api/profile.api';
import { profileKeys } from './profile.keys';

export function useUploadAvatar() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (avatarUrl: string) => {
      const { data } = await profileApi.updateAvatar(avatarUrl);

      return data;
    },

    onSuccess: (profile) => {
      queryClient.setQueryData(profileKeys.all, profile);
    },
  });
}
