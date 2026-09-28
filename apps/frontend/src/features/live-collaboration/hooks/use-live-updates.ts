'use client';
import { useEffect } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import type { LiveSessionMessage } from '@/features/live-collaboration/types/live-expert.types';
import { useSocket } from '@/providers/SocketProvider';

export function useLiveUpdates(workspaceId?: string) {
  const { socket } = useSocket();
  const client = useQueryClient();
  useEffect(() => {
    if (!socket || !workspaceId) return;
    const refreshRequests = () => {
      void client.invalidateQueries({ queryKey: ['expert-dashboard', workspaceId] });
      void client.invalidateQueries({ queryKey: ['operator-dashboard', workspaceId] });
      void client.invalidateQueries({ queryKey: ['manager-dashboard', workspaceId] });
      void client.invalidateQueries({ queryKey: ['collaboration-hub', workspaceId] });
      void client.invalidateQueries({ queryKey: ['live-request', workspaceId] });
    };
    const refreshExperts = () => {
      void client.invalidateQueries({ queryKey: ['expert-dashboard', workspaceId] });
      void client.invalidateQueries({ queryKey: ['operator-dashboard', workspaceId] });
      void client.invalidateQueries({ queryKey: ['manager-dashboard', workspaceId] });
      void client.invalidateQueries({ queryKey: ['live-experts', workspaceId] });
    };
    const refreshRoom = () => {
      void client.invalidateQueries({ queryKey: ['live-session', workspaceId] });
      refreshRequests();
    };
    const receiveMessage = ({
      sessionId,
      message,
    }: {
      sessionId: string;
      message: LiveSessionMessage;
    }) => {
      client.setQueryData<LiveSessionMessage[]>(
        ['live-session', workspaceId, sessionId, 'messages'],
        (previous) =>
          previous
            ? previous.some((entry) => entry.id === message.id)
              ? previous
              : [...previous, message].slice(-100)
            : previous,
      );
    };
    socket.on('live-request:updated', refreshRequests);
    socket.on('presence:updated', refreshExperts);
    socket.on('live-session:updated', refreshRoom);
    socket.on('live-session:message', receiveMessage);
    socket.on('connect', refreshRoom);
    return () => {
      socket.off('live-request:updated', refreshRequests);
      socket.off('presence:updated', refreshExperts);
      socket.off('live-session:updated', refreshRoom);
      socket.off('live-session:message', receiveMessage);
      socket.off('connect', refreshRoom);
    };
  }, [socket, workspaceId, client]);
}
