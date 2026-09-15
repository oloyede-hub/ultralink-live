'use client';
import { useEffect, useRef, useState } from 'react';
import { io, Socket } from 'socket.io-client';
import { Button } from '@/components/ui/button';
import { api } from '@/lib/axios';
import { useMediaDevices } from './use-media-devices';
import { useLiveMedia } from './use-live-media';
import { MediaTile } from './media-tile';
interface Pairing {
  credential: string;
  workspaceId: string;
  sessionId: string;
  expiresAt: string;
}
export function PhoneCameraPage() {
  const [pair, setPair] = useState<Pairing | null>(null),
    [error, setError] = useState('');
  const token = useRef('');
  const [pending, setPending] = useState(false);
  useEffect(() => {
    token.current ||= window.location.hash.slice(1);
    window.history.replaceState(null, '', window.location.pathname);
  }, []);
  const redeem = async () => {
    setPending(true);
    try {
      const { data } = await api.post<Pairing>('/live-camera/redeem', { token: token.current });
      setPair(data);
      token.current = '';
    } catch {
      setError('This camera link expired or was already used. Ask the operator for a new QR code.');
    } finally {
      setPending(false);
    }
  };
  return (
    <main className="min-h-screen space-y-4 bg-slate-950 p-5 text-slate-100">
      <h1 className="text-xl font-semibold">UltraLink Probe Camera</h1>
      {pair ? (
        <PairedCamera pair={pair} />
      ) : (
        <>
          <p className="text-sm">
            Share this phone&apos;s camera with the authorized participants in the paired session.
          </p>
          <Button disabled={pending} onClick={() => void redeem()}>
            Pair Camera
          </Button>
          {error && (
            <p role="alert" className="text-red-300">
              {error}
            </p>
          )}
        </>
      )}
    </main>
  );
}
function PairedCamera({ pair }: { pair: Pairing }) {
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
  return (
    <div className="space-y-4">
      <MediaTile title="Phone probe camera" stream={devices.sources.probe} muted />
      {sharing ? (
        <Button
          variant="destructive"
          onClick={() => {
            setSharing(false);
            devices.stop();
          }}
        >
          Stop Sharing
        </Button>
      ) : (
        <Button onClick={() => void share()}>Enable Camera and Share</Button>
      )}
      <p className="text-sm">{sharing ? media.state : 'Ready to share'} - Camera-only access</p>
      <p className="text-xs text-slate-400">
        Keep this page open. Access expires at {new Date(pair.expiresAt).toLocaleTimeString()}.
      </p>
      {(connectionError || media.error || devices.error) && (
        <p role="alert" className="text-red-300">
          {connectionError || media.error || devices.error}
        </p>
      )}
    </div>
  );
}
