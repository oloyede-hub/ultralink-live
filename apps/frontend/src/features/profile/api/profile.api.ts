import { api } from '@/lib/axios';

import type {
  CompleteProfilePayload,
  Profile,
  UpdatePreferencesPayload,
} from '@/features/profile/types';

export const profileApi = {
  getProfile() {
    return api.get<Profile>('/profile');
  },

  completeProfile(payload: CompleteProfilePayload) {
    return api.patch<Profile>('/profile', payload);
  },

  updatePreferences(payload: UpdatePreferencesPayload) {
    return api.patch<Profile>('/profile/preferences', payload);
  },

  updateAvatar(avatarUrl: string) {
    return api.post<Profile>('/profile/avatar', {
      avatarUrl,
    });
  },
};
