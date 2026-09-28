import { useMutation } from '@tanstack/react-query';

import { authApi } from '../api/auth.api';
import type { RegisterDto, VerifyEmailDto } from '../types';
import { useRouter, useSearchParams } from 'next/navigation';

export function useRegister() {
  const router = useRouter();
  const inviteToken = useSearchParams().get('invite');

  return useMutation({
    mutationFn: (data: RegisterDto) =>
      authApi.register({ ...data, inviteToken: inviteToken ?? undefined }),

    onSuccess: () => {
      const returnPath = inviteToken
        ? `/verify-email?invite=${encodeURIComponent(inviteToken)}`
        : '/verify-email';
      router.replace(returnPath);
    },
  });
}

export function useVerifyEmail() {
  const router = useRouter();
  const inviteToken = useSearchParams().get('invite');

  return useMutation({
    mutationFn: (data: VerifyEmailDto) => authApi.verifyEmail(data),

    onSuccess: () => {
      router.replace(inviteToken ? `/invite/${encodeURIComponent(inviteToken)}` : '/verify');
    },
  });
}
