import { useEffect } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

import { useAuthStore } from '@/features/auth/store/auth.store';
import { useSocket } from '@/providers/SocketProvider';
import { messagesApi } from '../api/messages.api';
import type { WorkspaceMessage } from '../types';

export function useMessages(participantId?: string) {
  const workspaceId = useAuthStore((state) => state.currentWorkspace?.id);
  const queryClient = useQueryClient();
  const { socket } = useSocket();
  const queryKey = ['workspace-messages', workspaceId, participantId];

  const query = useQuery({
    queryKey,
    queryFn: () => messagesApi.list(workspaceId!, participantId),
    enabled: Boolean(workspaceId),
    staleTime: 60_000,
  });

  useEffect(() => {
    if (!socket || !workspaceId) return;

    const handleNewMessage = (message: WorkspaceMessage) => {
      if (message.workspaceId !== workspaceId) return;
      if (participantId) {
        const belongsToConversation =
          (message.senderId === participantId &&
            message.recipientId === useAuthStore.getState().user?.id) ||
          (message.senderId === useAuthStore.getState().user?.id &&
            message.recipientId === participantId);
        if (!belongsToConversation) return;
      } else if (message.recipientId) {
        return;
      }

      queryClient.setQueryData<WorkspaceMessage[]>(queryKey, (old = []) => {
        if (old.some((item) => item.id === message.id)) return old;
        return [...old, message].slice(-100);
      });
    };

    const handleReconnect = () => {
      void queryClient.invalidateQueries({ queryKey });
    };

    socket.on('message:new', handleNewMessage);
    socket.on('connect', handleReconnect);

    return () => {
      socket.off('message:new', handleNewMessage);
      socket.off('connect', handleReconnect);
    };
  }, [queryClient, queryKey, socket, workspaceId]);

  const sendMessage = useMutation({
    mutationFn: (content: string) =>
      messagesApi.create(workspaceId!, { content, recipientId: participantId }),
    onSuccess: (message) => {
      queryClient.setQueryData<WorkspaceMessage[]>(queryKey, (old = []) => {
        if (old.some((item) => item.id === message.id)) return old;
        return [...old, message].slice(-100);
      });
    },
  });

  return {
    messages: query.data ?? [],
    isLoading: query.isLoading,
    sendMessage: sendMessage.mutateAsync,
    isSending: sendMessage.isPending,
    workspaceId,
  };
}
