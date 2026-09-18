import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { liveSessionApi } from '../api/live-session.api';
export function useSessionMessages(workspaceId: string, sessionId: string, onSent: () => void) {
  const client = useQueryClient(),
    queryKey = ['live-session', workspaceId, sessionId, 'messages'];
  const messages = useQuery({
    queryKey,
    queryFn: () => liveSessionApi.messages(workspaceId, sessionId),
    refetchInterval: 15000,
  });
  const send = useMutation({
    mutationFn: (content: string) => liveSessionApi.send(workspaceId, sessionId, content.trim()),
    onSuccess: () => {
      onSent();
      void client.invalidateQueries({ queryKey });
    },
  });
  return { messages, send };
}
