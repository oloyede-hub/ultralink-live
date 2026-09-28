'use client';
import { useEffect } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { useSocket } from '@/providers/SocketProvider';
export function useCollaborationUpdates(workspaceId?: string) {
  const { socket } = useSocket(),
    client = useQueryClient();
  useEffect(() => {
    if (!socket || !workspaceId) return;
    const refresh = () => {
      void client.invalidateQueries({ queryKey: ['expert-dashboard', workspaceId] });
      void client.invalidateQueries({ queryKey: ['operator-dashboard', workspaceId] });
      void client.invalidateQueries({ queryKey: ['manager-dashboard', workspaceId] });
      void client.invalidateQueries({ queryKey: ['collaboration-hub', workspaceId] });
      void client.invalidateQueries({ queryKey: ['calendar', workspaceId] });
      void client.invalidateQueries({ queryKey: ['collaborations', workspaceId] });
      void client.invalidateQueries({ queryKey: ['collaboration-slots', workspaceId] });
    };
    socket.on('collaboration:updated', refresh);
    socket.on('connect', refresh);
    socket.on('live-session:updated', refresh);
    return () => {
      socket.off('collaboration:updated', refresh);
      socket.off('connect', refresh);
      socket.off('live-session:updated', refresh);
    };
  }, [socket, workspaceId, client]);
}
