import { useRouter } from 'next/navigation';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { collaborationApi } from '@/features/live-collaboration/api/scheduling.api';
import type { Collaboration } from '@/features/live-collaboration/types/scheduling.types';
export function useCollaborationActions(request: Collaboration) {
  const client = useQueryClient(),
    router = useRouter();
  const update = useMutation({
    mutationFn: (action: 'accepted' | 'declined' | 'cancel') =>
      action === 'cancel'
        ? collaborationApi.cancel(request.workspaceId, request.id)
        : collaborationApi.respond(request.workspaceId, request.id, action),
    onSuccess: (value) => {
      client.setQueryData(['collaborations', request.workspaceId, 'request', request.id], value);
    },
    onSettled: () => {
      void client.invalidateQueries({ queryKey: ['collaborations', request.workspaceId] });
    },
  });
  const calendar = useMutation({
    mutationFn: () => collaborationApi.calendar(request.workspaceId, request.id),
  });
  const join = useMutation({
    mutationFn: () => collaborationApi.join(request.workspaceId, request.id),
    onSuccess: ({ sessionId }) =>
      router.push(`/dashboard/live-sessions/${sessionId}?workspace=${request.workspaceId}`),
  });
  return { update, calendar, join };
}
