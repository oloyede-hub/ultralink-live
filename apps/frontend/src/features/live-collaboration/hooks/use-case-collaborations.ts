import { useQuery } from '@tanstack/react-query';
import { collaborationApi } from '@/features/live-collaboration/api/scheduling.api';
import { useCollaborationUpdates } from './use-collaboration-updates';
export function useCaseCollaborations(workspaceId: string, caseId: string) {
  useCollaborationUpdates(workspaceId);
  const query = useQuery({
    queryKey: ['collaborations', workspaceId, 'case', caseId],
    queryFn: () => collaborationApi.list(workspaceId, caseId),
    refetchInterval: 15000,
  });
  return query;
}
