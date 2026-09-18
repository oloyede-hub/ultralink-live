'use client';
import { useEffect, useRef, useState } from 'react';
import type { Socket } from 'socket.io-client';
import type { Annotation, Point } from '@/features/live-collaboration/types/annotation.types';
export function useAnnotations(socket: Socket | null, enabled: boolean) {
  const [items, setItems] = useState<Annotation[]>([]);
  const [pointer, setPointer] = useState<Point | null>(null);
  const [error, setError] = useState('');
  const lastPointer = useRef(0);
  useEffect(() => {
    if (!socket || !enabled) return;
    let timeout: ReturnType<typeof setTimeout>;
    const update = (data: { items: Annotation[] }) => setItems(data.items);
    const point = (data: { point: Point }) => {
      setPointer(data.point);
      clearTimeout(timeout);
      timeout = setTimeout(() => setPointer(null), 1500);
    };
    socket.on('live-media:annotations', update);
    socket.on('live-media:pointer', point);
    socket.emit('live-media:control', { kind: 'sync' });
    return () => {
      socket.off('live-media:annotations', update);
      socket.off('live-media:pointer', point);
      clearTimeout(timeout);
    };
  }, [socket, enabled]);
  function send(kind: string, annotation?: Annotation, point?: Point) {
    if (!enabled || !socket?.connected) {
      setError('Join the session before annotating.');
      return;
    }
    if (kind === 'pointer') {
      if (Date.now() - lastPointer.current < 70) return;
      lastPointer.current = Date.now();
    }
    socket
      .timeout(5000)
      .emit(
        'live-media:control',
        { kind, annotation, point },
        (err: Error | null, result: { ok: boolean; message?: string }) => {
          if (kind !== 'pointer')
            setError(
              err
                ? 'Annotation connection interrupted.'
                : result?.ok
                  ? ''
                  : result?.message || 'Annotation failed.',
            );
        },
      );
  }
  return { items, pointer, error, send };
}
