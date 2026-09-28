import { useQuery } from '@tanstack/react-query';
import { api } from '@/lib/axios';
import { useCurrentUser } from '@/features/auth/hook/use-current-user';
export function useAdminQuery<T>(
  path: string,
  params: Record<string, string | number | undefined> = {},
) {
  const { data: user } = useCurrentUser();
  return useQuery({
    queryKey: ['platform-admin', user?.id, path, params],
    queryFn: ({ signal }) => api.get<T>(path, { params, signal }).then((r) => r.data),
    enabled: user?.role === 'SUPER_ADMIN',
    staleTime: 30000,
    refetchInterval: 60000,
    retry: 1,
  });
}
