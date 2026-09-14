'use client';

import { createContext, useContext, useEffect, useState } from 'react';
import type { Socket } from 'socket.io-client';

import { useAuthStore } from '@/features/auth/store/auth.store';
import { connectSocket, disconnectSocket } from '@/lib/socket';

type SocketContextValue = {
  socket: Socket | null;
  isConnected: boolean;
};

const SocketContext = createContext<SocketContextValue>({
  socket: null,
  isConnected: false,
});

export function SocketProvider({ children }: { children: React.ReactNode }) {
  const accessToken = useAuthStore((state) => state.accessToken);
  const [socket, setSocket] = useState<Socket | null>(null);
  const [isConnected, setIsConnected] = useState(false);

  useEffect(() => {
    if (!accessToken) {
      disconnectSocket();
      // eslint-disable-next-line react-hooks/set-state-in-effect
      setSocket(null);
      setIsConnected(false);
      return;
    }

    const nextSocket = connectSocket(accessToken);
    setSocket(nextSocket);
    setIsConnected(nextSocket.connected);

    const handleConnect = () => {
      setIsConnected(true);
      nextSocket.emit('presence:heartbeat');
    };
    const heartbeat = window.setInterval(() => {
      if (nextSocket.connected) nextSocket.emit('presence:heartbeat');
    }, 25_000);
    const handleDisconnect = () => setIsConnected(false);

    nextSocket.on('connect', handleConnect);
    nextSocket.on('disconnect', handleDisconnect);

    return () => {
      window.clearInterval(heartbeat);
      nextSocket.off('connect', handleConnect);
      nextSocket.off('disconnect', handleDisconnect);
      disconnectSocket();
      setIsConnected(false);
    };
  }, [accessToken]);

  return (
    <SocketContext.Provider value={{ socket, isConnected }}>{children}</SocketContext.Provider>
  );
}

export function useSocket() {
  return useContext(SocketContext);
}
