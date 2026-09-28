import { useQuery } from '@tanstack/react-query';
import { api } from '@/lib/axios';
import type { OwnerDashboardDto } from './owner-dashboard.types';

export function useOwnerDashboard(workspaceId: string) {
  return useQuery({
    queryKey: ['owner-dashboard', workspaceId],
    queryFn: ({ signal }) =>
      api
        .get<OwnerDashboardDto>(`/workspaces/${workspaceId}/dashboard/owner`, { signal })
        .then((r) => r.data),
    enabled: Boolean(workspaceId),
    staleTime: 15_000,
    refetchInterval: 30_000,
    retry: 1,
  });
}
