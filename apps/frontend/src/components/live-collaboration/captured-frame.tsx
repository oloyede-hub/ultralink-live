import { useEffect, useRef } from 'react';
import type { CapturedFrame as Frame } from '@/features/live-collaboration/types/annotation.types';
export function CapturedFrame({ frame }: { frame: Frame }) {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    ref.current?.getContext('2d')?.drawImage(frame.canvas, 0, 0);
  }, [frame]);
  return (
    <canvas
      ref={ref}
      width={frame.canvas.width}
      height={frame.canvas.height}
      className="block h-auto w-full"
      aria-label="Captured browser video frame"
    />
  );
}
