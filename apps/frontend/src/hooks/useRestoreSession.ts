import { useAuthStore } from '@/features/auth/store/auth.store';
import { authApi } from '@/features/auth/api/auth.api';

export function useRestoreSession() {
  const accessToken = useAuthStore((s: ReturnType<typeof useAuthStore>) => s.accessToken);

  const setAccessToken = useAuthStore((s: ReturnType<typeof useAuthStore>) => s.setAccessToken);

  const logout = useAuthStore((s: ReturnType<typeof useAuthStore>) => s.logout);

  async function restoreSession() {
    // Already authenticated
    if (accessToken) {
      return true;
    }

    try {
      const data = await authApi.refresh();

      setAccessToken(data.accessToken);

      return true;
    } catch {
      logout();

      return false;
    }
  }

  return {
    restoreSession,
  };
}
