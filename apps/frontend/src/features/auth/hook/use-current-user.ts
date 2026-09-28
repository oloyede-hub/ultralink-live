import { useQuery } from '@tanstack/react-query';

import { authApi } from '../api/auth.api';

export function useCurrentUser(enabled = true) {
  return useQuery({
    queryKey: ['me'],
    queryFn: authApi.getCurrentUser,
    enabled,
  });
}
