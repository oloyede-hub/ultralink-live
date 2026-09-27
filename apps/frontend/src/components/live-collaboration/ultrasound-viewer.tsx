'use client';
import { useEffect, useImperativeHandle, useRef, useState, type Ref } from 'react';
import type {
  Annotation,
  FramePair,
  Point,
  Tool,
} from '@/features/live-collaboration/types/annotation.types';
import { normalizedPoint } from '@/features/live-collaboration/types/annotation.types';
import { AnnotationOverlay } from './annotation-overlay';
import { CapturedFrame } from './captured-frame';
import { captureFrame } from '@/features/live-collaboration/lib/capture-frame';
import { MonitorUp, Maximize } from 'lucide-react';
import { Input } from '@/components/ui/input';
import { useFittedFrame } from './room/use-fitted-frame';
import { Button } from '@/components/ui/button';
export type UltrasoundViewerHandle = { freeze: () => void };
export function UltrasoundViewer({
  ref,
  showTools = false,
  tool,
  onDimensions,
  operator = false,
  stream,
  probe,
  items,
  pointer,
  canAnnotate,
  locked = false,
  frozen,
  onCapture,
  onCommand,
}: {
  ref?: Ref<UltrasoundViewerHandle>;
  showTools?: boolean;
  tool: Tool;
  onDimensions: (size: { width: number; height: number }) => void;
  operator?: boolean;
  stream?: MediaStream;
  probe?: MediaStream;
  items: Annotation[];
  pointer: Point | null;
  canAnnotate: boolean;
  locked?: boolean;
  frozen: FramePair | null;
  onCapture: (pair: FramePair | null) => void;
  onCommand: (kind: string, annotation?: Annotation, point?: Point) => void;
}) {
  const video = useRef<HTMLVideoElement>(null),
    probeVideo = useRef<HTMLVideoElement>(null);
  const [dimensions, setDimensions] = useState({ width: 1280, height: 720 });
  const [text, setText] = useState('');
  const [draft, setDraft] = useState<Annotation | null>(null),
    [error, setError] = useState('');
  const [playRequired, setPlayRequired] = useState(false);
  useEffect(() => {
    const element = video.current;
    if (!element) return;
    element.srcObject = stream || null;
    if (stream) void element.play().catch(() => setPlayRequired(true));
    return () => {
      element.srcObject = null;
    };
  }, [stream]);
  useEffect(() => {
    const element = probeVideo.current;
    if (!element) return;
    element.srcObject = probe || null;
    if (probe) void element.play().catch(() => undefined);
    return () => {
      element.srcObject = null;
    };
  }, [probe]);
  function freeze() {
    if (frozen) {
      onCapture(null);
      return;
    }
    try {
      const ultrasound = captureFrame(video.current);
      const probeFrame =
        probeVideo.current?.readyState && probeVideo.current.readyState >= 2
          ? captureFrame(probeVideo.current)
          : undefined;
      onCapture({ ultrasound, probe: probeFrame, requestId: crypto.randomUUID() });
      setError('');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Capture failed.');
    }
  }
  useImperativeHandle(ref, () => ({ freeze }));
  const size = frozen
    ? { width: frozen.ultrasound.canvas.width, height: frozen.ultrasound.canvas.height }
    : dimensions;
  const { measure, style } = useFittedFrame(size.width, size.height);
  return (
    <div
      data-ultrasound-viewer
      className="flex min-h-0 min-w-0 flex-1 flex-col overflow-hidden rounded-2xl border border-border bg-background text-foreground"
    >
      <div className="flex shrink-0 items-center justify-between gap-2 bg-card/70 px-4 py-3 text-xs">
        <strong className="flex items-center gap-2">
          <MonitorUp className="size-4" />
          Ultrasound{operator ? '' : ' (Operator)'}
        </strong>
        <span
          className={frozen ? 'text-warning' : stream ? 'text-success' : 'text-muted-foreground'}
        >
          {frozen ? 'FROZEN - Browser frame' : stream ? 'LIVE' : 'No signal'}
        </span>
        <Button
          variant="outline"
          size="icon"
          className="size-8"
          aria-label="Expand ultrasound"
          title="Expand ultrasound"
          onClick={(event) => {
            const element = event.currentTarget.closest('[data-ultrasound-viewer]');
            if (document.fullscreenElement) void document.exitFullscreen();
            else
              void element
                ?.requestFullscreen()
                .catch(() => setError('Full screen is unavailable in this browser.'));
          }}
        >
          <Maximize className="size-4" />
        </Button>
      </div>
      <div
        ref={measure}
        className="flex min-h-0 flex-1 items-center justify-center overflow-hidden"
      >
        <div className="relative shrink-0" style={style}>
          <video
            ref={video}
            autoPlay
            playsInline
            muted
            className={'h-full w-full object-contain ' + (frozen ? 'invisible absolute' : '')}
            onLoadedMetadata={() => {
              if (video.current?.videoWidth) {
                const size = { width: video.current.videoWidth, height: video.current.videoHeight };
                setDimensions(size);
                onDimensions(size);
              }
            }}
          />
          {frozen && <CapturedFrame frame={frozen.ultrasound} />}
          {!stream && !frozen && (
            <p className="absolute inset-0 grid place-items-center text-sm text-muted-foreground">
              No ultrasound signal
            </p>
          )}
          <AnnotationOverlay
            items={draft ? [...items, draft] : items}
            pointer={pointer}
            {...size}
          />
          {canAnnotate && !locked && stream && (
            <div
              className="absolute inset-0 touch-none"
              aria-label="Draw on ultrasound image"
              style={{ cursor: tool === 'pointer' ? 'crosshair' : 'cell' }}
              onPointerDown={(event) => {
                if (event.button !== 0 || tool === 'pointer') return;
                const point = normalizedPoint(
                  event.clientX,
                  event.clientY,
                  event.currentTarget.getBoundingClientRect(),
                );
                if (tool === 'text') {
                  if (text.trim())
                    onCommand('add', {
                      id: crypto.randomUUID(),
                      type: tool,
                      points: [point],
                      text: text.trim(),
                    });
                  return;
                }
                event.currentTarget.setPointerCapture(event.pointerId);
                setDraft({ id: crypto.randomUUID(), type: tool, points: [point, point] });
              }}
              onPointerMove={(event) => {
                const point = normalizedPoint(
                  event.clientX,
                  event.clientY,
                  event.currentTarget.getBoundingClientRect(),
                );
                if (tool === 'pointer') onCommand('pointer', undefined, point);
                else if (draft)
                  setDraft({
                    ...draft,
                    points:
                      draft.type === 'draw'
                        ? [...draft.points.slice(0, 510), point]
                        : [draft.points[0], point],
                  });
              }}
              onPointerUp={() => {
                if (draft) onCommand('add', draft);
                setDraft(null);
              }}
              onPointerCancel={() => setDraft(null)}
            />
          )}
          {playRequired && (
            <Button
              className="absolute bottom-3 left-3"
              onClick={() =>
                void video.current
                  ?.play()
                  .then(() => setPlayRequired(false))
                  .catch(() => setError('Video playback could not start.'))
              }
            >
              Play ultrasound
            </Button>
          )}
        </div>
      </div>
      {showTools && tool === 'text' && (
        <Input
          aria-label="Annotation text"
          value={text}
          maxLength={120}
          placeholder="Label to place on the image"
          disabled={locked || !canAnnotate}
          onChange={(event) => setText(event.target.value)}
          className="shrink-0"
        />
      )}
      <video ref={probeVideo} autoPlay muted playsInline className="hidden" aria-hidden="true" />
      {error && (
        <p role="alert" className="p-3 text-sm text-destructive">
          {error}
        </p>
      )}
    </div>
  );
}
