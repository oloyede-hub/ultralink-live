import { useQuery } from '@tanstack/react-query';
import { api } from '@/lib/axios';
import { useLiveUpdates } from '@/features/live-collaboration/hooks/use-live-updates';
import { useCollaborationUpdates } from '@/features/live-collaboration/hooks/use-collaboration-updates';
import type { ExpertDashboardDto, ExpertTab } from './expert-dashboard.types';

export function useExpertDashboard(
  workspaceId: string,
  userId: string | undefined,
  tab: ExpertTab,
  page: number,
) {
  useLiveUpdates(workspaceId);
  useCollaborationUpdates(workspaceId);
  return useQuery({
    queryKey: ['expert-dashboard', workspaceId, userId, tab, page],
    queryFn: ({ signal }) =>
      api
        .get<ExpertDashboardDto>(`/workspaces/${workspaceId}/dashboard/expert`, {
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
