import { useEffect, useRef, useState } from 'react';
import { VideoOff, Volume2, Maximize } from 'lucide-react';
import { Button } from '@/components/ui/button';
export function MediaTile({
  stream,
  title,
  muted = false,
  large = false,
  overlay = false,
  onVideo,
}: {
  stream?: MediaStream;
  title: string;
  muted?: boolean;
  large?: boolean;
  overlay?: boolean;
  onVideo?: (video: HTMLVideoElement | null) => void;
}) {
  const tile = useRef<HTMLElement>(null);
  const video = useRef<HTMLVideoElement>(null),
    [blocked, setBlocked] = useState(false);
  useEffect(() => {
    const element = video.current;
    if (!element) return;
    element.srcObject = stream || null;
    if (stream)
      void element
        .play()
        .then(() => setBlocked(false))
        .catch(() => setBlocked(true));
    onVideo?.(element);
    return () => {
      element.srcObject = null;
      onVideo?.(null);
    };
  }, [stream, onVideo]);
  return (
    <section
      ref={tile}
      className="relative shrink-0 overflow-hidden rounded-xl border border-border bg-background"
    >
      <div
        className={
          'flex items-center justify-between gap-2 px-3 py-2 text-xs font-semibold text-foreground ' +
          (overlay
            ? 'absolute inset-x-0 top-0 z-10 bg-gradient-to-b from-background/90 to-transparent'
            : 'border-b border-border')
        }
      >
        <h3 className={overlay ? 'rounded-lg bg-background/80 px-2 py-1' : undefined}>{title}</h3>
        <Button
          size="xs"
          variant="ghost"
          className="h-6 px-1"
          aria-label={'Expand ' + title}
          onClick={() => void tile.current?.requestFullscreen().catch(() => undefined)}
        >
          <Maximize className="size-3" />
        </Button>
      </div>
      <div className={large ? 'relative aspect-video min-h-64' : 'relative aspect-video'}>
        <video
          ref={video}
          autoPlay
          playsInline
          muted={muted}
          className="h-full w-full object-contain"
        />
        {!stream && (
          <div className="absolute inset-0 flex flex-col items-center justify-center gap-2 text-xs text-muted-foreground">
            <VideoOff className="size-7" />
            <span>Waiting for {title.toLowerCase()}</span>
          </div>
        )}
        {blocked && (
          <Button
            size="sm"
            className="absolute bottom-3 left-3"
            leftIcon={<Volume2 />}
            onClick={() => void video.current?.play().then(() => setBlocked(false))}
          >
            Play media / enable audio
          </Button>
        )}
      </div>
    </section>
  );
}
