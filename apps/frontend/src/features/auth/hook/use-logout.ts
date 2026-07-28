import { useMutation } from '@tanstack/react-query';

import { authApi } from '../api/auth.api';
import { useAuthStore } from '../store/auth.store';
import { queryClient } from '@/lib/query-client';

export function useLogout() {
  const clearAuth = useAuthStore((state) => state.clearAuth);

  return useMutation({
    mutationFn: authApi.logout,

    onSuccess: () => {
      clearAuth();
      queryClient.clear();
    },
  });
}
