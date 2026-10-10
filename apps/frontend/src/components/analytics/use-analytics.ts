import { useQuery } from '@tanstack/react-query';
import { api } from '@/lib/axios';
import type { AnalyticsDto, AnalyticsFilter } from './analytics.types';

export function useAnalytics(
  workspaceId: string,
  userId: string,
  role: string,
  filter: AnalyticsFilter,
) {
  return useQuery({
    queryKey: ['analytics', userId, workspaceId, role, filter],
    queryFn: ({ signal }) =>
      api
        .get<AnalyticsDto>(`/workspaces/${workspaceId}/analytics`, { params: filter, signal })
        .then((r) => r.data),
    enabled: Boolean(workspaceId && userId && role),
    staleTime: 30_000,
    retry: 1,
    // Do not retain data from another workspace, role or filter while loading.
  });
}
