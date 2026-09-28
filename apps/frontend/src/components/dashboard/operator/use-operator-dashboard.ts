import { useQuery } from '@tanstack/react-query';
import { api } from '@/lib/axios';
import { useLiveUpdates } from '@/features/live-collaboration/hooks/use-live-updates';
import { useCollaborationUpdates } from '@/features/live-collaboration/hooks/use-collaboration-updates';
import type { OperatorDashboardDto, OperatorTab } from './operator-dashboard.types';

export function useOperatorDashboard(
  workspaceId: string,
  userId: string | undefined,
  tab: OperatorTab,
  page: number,
) {
  useLiveUpdates(workspaceId);
  useCollaborationUpdates(workspaceId);
  return useQuery({
    queryKey: ['operator-dashboard', workspaceId, userId, tab, page],
    queryFn: ({ signal }) =>
      api
        .get<OperatorDashboardDto>(`/workspaces/${workspaceId}/dashboard/operator`, {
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
