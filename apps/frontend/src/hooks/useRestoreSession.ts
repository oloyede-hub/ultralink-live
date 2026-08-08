'use client';

import { useCallback, useRef } from 'react';

import { authApi } from '@/features/auth/api/auth.api';
import { useAuthStore } from '@/features/auth/store/auth.store';

export function useRestoreSession() {
  const accessToken = useAuthStore((s) => s.accessToken);
  const setAccessToken = useAuthStore((s) => s.setAccessToken);
  const logout = useAuthStore((s) => s.logout);

  /**
   * Prevent multiple refresh requests
   */
  const refreshing = useRef<Promise<boolean> | null>(null);

  const restoreSession = useCallback(async (): Promise<boolean> => {
    if (accessToken) {
      return true;
    }

    /**
     * Another refresh is already in progress.
     * Reuse it instead of firing another request.
     */
    if (refreshing.current) {
      return refreshing.current;
    }

    refreshing.current = (async () => {
      try {
        const tokens = await authApi.refresh();
        console.log('🔄 Session restored with new access token:', tokens);
        // setAccessToken(accessToken);

        return true;
      } catch {
        logout();

        return false;
      } finally {
        refreshing.current = null;
      }
    })();

    return refreshing.current;
  }, [accessToken, logout, setAccessToken]);

  return {
    restoreSession,
  };
}
