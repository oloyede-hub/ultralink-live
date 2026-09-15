'use client';
import { useEffect, useRef, useState } from 'react';
import type { Socket } from 'socket.io-client';
import { api } from '@/lib/axios';
import { collaborationError } from '@/components/schedule-collaboration/collaboration.api';
import { LiveKitMedia, type LiveKitGrant } from './livekit-media';
import type { LocalSources, MediaState, NetworkStats, RemoteSource } from './media.types';
export function useLiveMedia(
  socket: Socket | null,
  workspaceId: string,
  sessionId: string,
  enabled: boolean,
  sources: LocalSources,
  auxiliary = false,
) {
  const [state, setState] = useState<MediaState>('READY'),
    [error, setError] = useState('');
  const [remote, setRemote] = useState<RemoteSource[]>([]),
    [network, setNetwork] = useState<NetworkStats>({ quality: 'checking' });
  const transport = useRef<LiveKitMedia | null>(null),
    latest = useRef(sources);
  useEffect(() => {
    latest.current = sources;
    if (transport.current) void transport.current.update(sources);
  }, [sources]);
  useEffect(() => {
    if (!socket || !enabled) return;
    let stopped = false,
      joining = false;
    const join = async () => {
      if (joining) return;
      joining = true;
      try {
        const control = (await socket.timeout(10000).emitWithAck('live-media:join', {
          workspaceId,
          sessionId,
          controlsOnly: !auxiliary,
        })) as LiveKitGrant & { ok: boolean; message?: string };
        if (!control.ok) throw new Error(control.message || 'Unable to join session controls.');
        if (stopped || transport.current) return;
        const data = auxiliary
          ? control
          : (
              await api.get<LiveKitGrant>(
                '/workspaces/' + workspaceId + '/live-sessions/' + sessionId + '/media/token',
              )
            ).data;
        if (stopped) return;
        if (transport.current) return;
        const next = new LiveKitMedia(setRemote, setState, setNetwork, setError);
        transport.current = next;
        setError('');
        await next.connect(data, latest.current, auxiliary);
        if (stopped) next.close();
        else await next.update(latest.current);
      } catch (error) {
        if (stopped) return;
        const message = collaborationError(error);
        setState('FAILED');
        setError(message);
        transport.current?.close();
        transport.current = null;
      } finally {
        joining = false;
      }
    };
    const revoked = ({ message }: { message: string }) => {
      transport.current?.close();
      transport.current = null;
      setState('ENDED');
      setError(message);
    };
    const connectionError = () =>
      setError(
        'Session control connection failed. Check your connection and sign in again if needed.',
      );
    const connected = () => void join();
    socket.on('connect', connected);
    socket.on('connect_error', connectionError);
    socket.on('live-media:revoked', revoked);
    const initialize = setTimeout(() => {
      if (socket.connected) void join();
      else setState('CONNECTING');
    }, 0);
    return () => {
      stopped = true;
      clearTimeout(initialize);
      socket.off('connect', connected);
      socket.off('connect_error', connectionError);
      socket.off('live-media:revoked', revoked);
      socket.emit('live-media:leave');
      transport.current?.close();
      transport.current = null;
    };
  }, [socket, workspaceId, sessionId, enabled, auxiliary]);
  return { state, error, remote, network };
}
