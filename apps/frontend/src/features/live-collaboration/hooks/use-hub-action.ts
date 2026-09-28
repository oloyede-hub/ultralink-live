import { useAuthStore } from '@/features/auth/store/auth.store';
import { useRouter } from 'next/navigation';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { liveExpertApi } from '@/features/live-collaboration/api/live-expert.api';
import { collaborationApi } from '@/features/live-collaboration/api/scheduling.api';
import type { HubItem } from '../types/hub.types';
export function useHubAction(item: HubItem) {
  const router = useRouter(),
    client = useQueryClient();
  const action = useMutation({
    mutationFn: async (choice: 'join' | 'accepted' | 'declined') => {
      if (choice === 'join') return collaborationApi.join(item.workspaceId, item.id);
      return item.kind === 'scheduled'
        ? collaborationApi.respond(item.workspaceId, item.id, choice)
        : liveExpertApi.respond(item.workspaceId, item.id, choice);
    },
    onSuccess: (result, choice) => {
      void client.invalidateQueries({ queryKey: ['expert-dashboard', item.workspaceId] });
      void client.invalidateQueries({ queryKey: ['operator-dashboard', item.workspaceId] });
      void client.invalidateQueries({ queryKey: ['manager-dashboard', item.workspaceId] });
      void client.invalidateQueries({ queryKey: ['clinical-cases', item.workspaceId] });
      void client.invalidateQueries({ queryKey: ['collaboration-hub'] });
      void client.invalidateQueries({ queryKey: ['calendar'] });
      void client.invalidateQueries({ queryKey: ['collaborations'] });
      void client.invalidateQueries({ queryKey: ['live-request'] });
      if (
        useAuthStore.getState().currentWorkspace?.id === item.workspaceId &&
        result.sessionId &&
        (choice === 'join' || (choice === 'accepted' && item.kind === 'request'))
      )
        router.push(
          '/dashboard/live-sessions/' + result.sessionId + '?workspace=' + item.workspaceId,
        );
    },
    onError: () => {
      void client.invalidateQueries({ queryKey: ['expert-dashboard', item.workspaceId] });
      void client.invalidateQueries({ queryKey: ['operator-dashboard', item.workspaceId] });
      void client.invalidateQueries({ queryKey: ['manager-dashboard', item.workspaceId] });
      void client.invalidateQueries({ queryKey: ['clinical-cases', item.workspaceId] });
      void client.invalidateQueries({ queryKey: ['collaboration-hub'] });
    },
  });
  return action;
}
