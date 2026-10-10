import { useQuery } from '@tanstack/react-query';

import { profileApi } from '../api/profile.api';
import { profileKeys } from './profile.keys';
import { useAuthStore } from '@/features/auth/store/auth.store';

export function useProfile() {
  const userId = useAuthStore((s) => s.user?.id);
  return useQuery({
    queryKey: profileKeys.user(userId),
    enabled: Boolean(userId),
    queryFn: async () => {
      const { data } = await profileApi.getProfile();
      const auth = useAuthStore.getState();
      if (auth.user?.id === data.id) auth.setProfile(data);
      return data;
    },
  });
}
