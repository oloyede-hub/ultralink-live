import { useMutation } from '@tanstack/react-query';
import { useRouter } from 'next/navigation';
import { authApi } from '../api/auth.api';
import type { LoginDto } from '../types';
import { useAuthStore } from '../store/auth.store';
import toast from 'react-hot-toast';

export function useLogin() {
  const router = useRouter();
  const setAccessToken = useAuthStore((state) => state.setAccessToken);
  const clearAuth = useAuthStore((state) => state.clearAuth);

  return useMutation({
    mutationFn: async (data: LoginDto) => {
      clearAuth();
      return authApi.login(data);
    },

    onSuccess: async ({ accessToken }) => {
      setAccessToken(accessToken);
      router.replace('/bootstrap');
    },
    onError: (error) => {
      toast.error(
        error instanceof Error && 'response' in error
          ? (() => {
              const message = (
                error as {
                  response?: { data?: { message?: string | string[] } };
                }
              ).response?.data?.message;
              return Array.isArray(message)
                ? message.join(', ')
                : (message ?? 'Unable to sign in.');
            })()
          : error instanceof Error
            ? error.message
            : 'Unable to sign in.',
      );
    },
  });
}
