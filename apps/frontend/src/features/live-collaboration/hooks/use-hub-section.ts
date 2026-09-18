import { keepPreviousData, useQuery } from '@tanstack/react-query';
import { getHubSection, type HubSectionName } from '@/features/live-collaboration/api/hub.api';
export function useHubSection(workspaceId: string, section: HubSectionName, page: number) {
  return useQuery({
    queryKey: ['collaboration-hub', workspaceId, section, page],
    queryFn: ({ signal }) => getHubSection(workspaceId, section, page, signal),
    placeholderData: keepPreviousData,
    staleTime: 10_000,
    refetchInterval: 15_000,
  });
}
