'use client';

import { useCallback } from 'react';
import { useAuthStore } from '@/features/auth/store/auth.store';
import { isAuthenticationError, refreshAccessToken } from '@/lib/axios';

export function useRestoreSession() {
  const restoreSession = useCallback(async (): Promise<boolean> => {
    if (useAuthStore.getState().accessToken) return true;
    try {
      await refreshAccessToken();
      return true;
    } catch (error) {
      if (isAuthenticationError(error)) return false;
      throw error;
    }
  }, []);
  return { restoreSession };
}
