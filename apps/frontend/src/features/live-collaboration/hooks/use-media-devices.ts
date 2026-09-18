'use client';
import { useCallback, useEffect, useRef, useState } from 'react';
import type { LocalSources, MediaKind } from '@/features/live-collaboration/types/media.types';
export function useMediaDevices() {
  const [devices, setDevices] = useState<MediaDeviceInfo[]>([]),
    [sources, setSources] = useState<LocalSources>({});
  const [error, setError] = useState(''),
    [pending, setPending] = useState<MediaKind | null>(null);
  const live = useRef<LocalSources>({}),
    generation = useRef(0);
  const refresh = useCallback(async () => {
    if (navigator.mediaDevices) setDevices(await navigator.mediaDevices.enumerateDevices());
  }, []);
  const stop = useCallback((kind?: MediaKind) => {
    for (const key of Object.keys(live.current) as MediaKind[])
      if (!kind || kind === key) {
        live.current[key]?.getTracks().forEach((track) => track.stop());
        delete live.current[key];
      }
    setSources({ ...live.current });
  }, []);
  useEffect(() => {
    const activeSources = live.current;
    const lifecycle = generation;
    const initialize = setTimeout(
      () =>
        void refresh().catch(() =>
          setError('Unable to list devices. Use HTTPS and allow camera access.'),
        ),
      0,
    );
    navigator.mediaDevices?.addEventListener('devicechange', refresh);
    return () => {
      clearTimeout(initialize);
      lifecycle.current++;
      Object.values(activeSources).forEach((stream) =>
        stream?.getTracks().forEach((track) => track.stop()),
      );
      navigator.mediaDevices?.removeEventListener('devicechange', refresh);
    };
  }, [refresh]);
  const select = async (kind: MediaKind, deviceId?: string, rearCamera = false) => {
    if (!navigator.mediaDevices) {
      setError('Camera capture requires HTTPS or localhost.');
      return;
    }
    setPending(kind);
    setError('');
    const version = generation.current;
    try {
      if (
        kind !== 'audio' &&
        deviceId &&
        Object.entries(live.current).some(
          ([key, stream]) =>
            key !== kind && stream?.getVideoTracks()[0]?.getSettings().deviceId === deviceId,
        )
      )
        throw Error('Choose a different device for each video feed.');
      const stream = await navigator.mediaDevices.getUserMedia(
        kind === 'audio'
          ? {
              audio: {
                deviceId: deviceId ? { exact: deviceId } : undefined,
                echoCancellation: true,
                noiseSuppression: true,
              },
              video: false,
            }
          : {
              audio: false,
              video: {
                deviceId: deviceId ? { exact: deviceId } : undefined,
                facingMode: rearCamera ? { ideal: 'environment' } : undefined,
                width: { ideal: kind === 'ultrasound' ? 1920 : 1280 },
                height: { ideal: kind === 'ultrasound' ? 1080 : 720 },
                frameRate: { ideal: 30 },
              },
            },
      );
      if (version !== generation.current) {
        stream.getTracks().forEach((track) => track.stop());
        return;
      }
      stop(kind);
      live.current[kind] = stream;
      setSources({ ...live.current });
      stream.getTracks().forEach((track) =>
        track.addEventListener('ended', () => {
          if (live.current[kind] === stream) {
            stop(kind);
            setError(kind + ' signal lost. Reconnect or choose another source.');
          }
        }),
      );
      await refresh();
      return true;
    } catch (e) {
      setError(
        e instanceof DOMException && e.name === 'NotAllowedError'
          ? 'Permission denied. Allow camera/microphone access in your browser.'
          : e instanceof Error
            ? e.message
            : 'Device unavailable.',
      );
    } finally {
      setPending(null);
    }
  };
  return { devices, sources, error, pending, select, stop };
}
