import { useMutation } from '@tanstack/react-query';

import { authApi } from '../api/auth.api';
import type { RegisterDto } from '../types';
import { useAuthStore } from '../store/auth.store';
import { useRouter } from 'next/navigation';

export function useRegister() {
  const router = useRouter();
  const setAccessToken = useAuthStore((state) => state.setAccessToken);

  return useMutation({
    mutationFn: (data: RegisterDto) => authApi.register(data),

    onSuccess: ({ accessToken }) => {
      setAccessToken(accessToken);
      router.replace('/bootstrap');
    },
  });
}
