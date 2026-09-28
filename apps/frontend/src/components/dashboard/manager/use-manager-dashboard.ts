import { useQuery } from '@tanstack/react-query';
import { api } from '@/lib/axios';
import { useLiveUpdates } from '@/features/live-collaboration/hooks/use-live-updates';
import { useCollaborationUpdates } from '@/features/live-collaboration/hooks/use-collaboration-updates';
import type { ManagerDashboardDto, ManagerTab } from './manager-dashboard.types';

export function useManagerDashboard(
  workspaceId: string,
  userId: string | undefined,
  tab: ManagerTab,
  page: number,
) {
  useLiveUpdates(workspaceId);
  useCollaborationUpdates(workspaceId);
  return useQuery({
    queryKey: ['manager-dashboard', workspaceId, userId, tab, page],
    queryFn: ({ signal }) =>
      api
        .get<ManagerDashboardDto>(`/workspaces/${workspaceId}/dashboard/manager`, {
          params: { tab, page },
          signal,
        })
        .then((r) => r.data),
    enabled: Boolean(workspaceId && userId),
    staleTime: 10_000,
    refetchInterval: 15_000,
    retry: 1,
  });
}
