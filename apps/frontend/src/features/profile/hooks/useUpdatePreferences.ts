import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useTheme } from 'next-themes';
import { useAuthStore } from '@/features/auth/store/auth.store';

import { profileApi } from '../api/profile.api';
import { profileKeys } from './profile.keys';

import type { UpdatePreferencesPayload } from '../types';

export function useUpdatePreferences() {
  const queryClient = useQueryClient();
  const { setTheme } = useTheme();
  const setProfile = useAuthStore((state) => state.setProfile);

  return useMutation({
    mutationFn: async (payload: UpdatePreferencesPayload) => {
      const { data } = await profileApi.updatePreferences(payload);

      return data;
    },

    onSuccess: (profile, payload) => {
      queryClient.setQueryData(profileKeys.user(profile.id), profile);
      if (useAuthStore.getState().user?.id !== profile.id) return;
      setProfile(profile);
      if (typeof payload.darkMode === 'boolean') {
        setTheme(profile.darkMode ? 'dark' : 'light');
      }
    },
  });
}
