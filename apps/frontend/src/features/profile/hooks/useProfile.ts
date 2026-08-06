import { useQuery } from '@tanstack/react-query';

import { profileApi } from '../api/profile.api';
import { profileKeys } from './profile.keys';

export function useProfile() {
  return useQuery({
    queryKey: profileKeys.all,
    queryFn: async () => {
      const { data } = await profileApi.getProfile();
      return data;
    },
  });
}
