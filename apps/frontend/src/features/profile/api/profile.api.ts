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

  updateAvatar(file: File, onProgress?: (percent: number) => void) {
    const body = new FormData();
    body.append('avatar', file);
    return api.post<Profile>('/profile/avatar', body, {
      onUploadProgress: (event) =>
        onProgress?.(Math.round((event.loaded * 100) / (event.total || file.size))),
    });
  },
  removeAvatar() {
    return api.delete<Profile>('/profile/avatar');
  },
};
