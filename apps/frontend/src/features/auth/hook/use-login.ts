import { useMutation } from '@tanstack/react-query';
import { useRouter } from 'next/navigation';
import { authApi } from '../api/auth.api';
import type { LoginDto } from '../types';
import { useAuthStore } from '../store/auth.store';

export function useLogin() {
  const router = useRouter();
  const setAccessToken = useAuthStore((state) => state.setAccessToken);

  return useMutation({
    mutationFn: (data: LoginDto) => authApi.login(data),

    onSuccess: async ({ accessToken }) => {
      setAccessToken(accessToken);
      router.replace('/bootstrap');
    },
  });
}
