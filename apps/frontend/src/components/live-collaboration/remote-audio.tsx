import { useEffect, useRef, useState } from 'react';
import { Button } from '@/components/ui/button';
export function RemoteAudio({
  stream,
  name,
  muted,
}: {
  stream: MediaStream;
  name: string;
  muted: boolean;
}) {
  const ref = useRef<HTMLAudioElement>(null),
    [blocked, setBlocked] = useState(false);
  useEffect(() => {
    const audio = ref.current;
    if (!audio) return;
    audio.srcObject = stream;
    void audio.play().catch(() => setBlocked(true));
    return () => {
      audio.srcObject = null;
    };
  }, [stream]);
  return (
    <>
      <audio ref={ref} autoPlay muted={muted} />
      {blocked && (
        <Button size="sm" onClick={() => void ref.current?.play().then(() => setBlocked(false))}>
          Play audio from {name}
        </Button>
      )}
    </>
  );
}
