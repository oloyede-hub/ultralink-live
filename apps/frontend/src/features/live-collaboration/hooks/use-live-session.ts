import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { liveSessionApi } from '../api/live-session.api';
export function useLiveSession(workspaceId: string, sessionId: string) {
  const client = useQueryClient(),
    queryKey = ['live-session', workspaceId, sessionId];
  const room = useQuery({
    queryKey,
    queryFn: () => liveSessionApi.room(workspaceId, sessionId),
    refetchInterval: 15000,
  });
  const join = useMutation({
    mutationFn: () => liveSessionApi.join(workspaceId, sessionId),
    onSuccess: (session) => client.setQueryData(queryKey, session),
  });
  const end = useMutation({
    mutationFn: () => liveSessionApi.end(workspaceId, sessionId),
    onSuccess: (session) => client.setQueryData(queryKey, session),
  });
  const leave = useMutation({ mutationFn: () => liveSessionApi.leave(workspaceId, sessionId) });
  return { room, join, end, leave };
}
