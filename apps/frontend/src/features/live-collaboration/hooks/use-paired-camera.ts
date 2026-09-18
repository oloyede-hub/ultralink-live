import { useEffect, useState } from 'react';
import { io, Socket } from 'socket.io-client';
import type { PhonePairing } from '../types/capture.types';
import { useMediaDevices } from './use-media-devices';
import { useLiveMedia } from './use-live-media';
export function usePairedCamera(pair: PhonePairing) {
  const devices = useMediaDevices(),
    [socket, setSocket] = useState<Socket | null>(null),
    [sharing, setSharing] = useState(false);
  const [connectionError, setConnectionError] = useState('');
  useEffect(() => {
    const next = io(process.env.NEXT_PUBLIC_API_URL, {
      auth: { cameraToken: pair.credential },
      withCredentials: true,
    });
    next.on('connect', () => {
      setSocket(next);
      setConnectionError('');
    });
    next.on('connect_error', () =>
      setConnectionError(
        'Camera connection failed. Check the network and generate a new pairing link if it expired.',
      ),
    );
    next.on('disconnect', (reason) => {
      if (reason === 'io server disconnect')
        setConnectionError('Camera access ended. Ask the operator to pair this phone again.');
    });
    return () => {
      next.disconnect();
    };
  }, [pair.credential]);
  const media = useLiveMedia(
    socket,
    pair.workspaceId,
    pair.sessionId,
    sharing,
    devices.sources,
    true,
  );
  const stopDevices = devices.stop;
  useEffect(() => {
    if (media.state === 'ENDED') stopDevices();
  }, [media.state, stopDevices]);
  const share = async () => {
    if (await devices.select('probe', undefined, true)) setSharing(true);
  };
  return { devices, sharing, setSharing, connectionError, media, share };
}
