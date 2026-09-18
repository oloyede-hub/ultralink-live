'use client';
import { useEffect, useRef, useState } from 'react';
import type {
  Annotation,
  FramePair,
  Point,
  Tool,
} from '@/features/live-collaboration/types/annotation.types';
import { normalizedPoint } from '@/features/live-collaboration/types/annotation.types';
import { AnnotationOverlay } from './annotation-overlay';
import { AnnotationToolbar } from './annotation-toolbar';
import { CapturedFrame } from './captured-frame';
import { captureFrame } from '@/features/live-collaboration/lib/capture-frame';
import { Button } from '@/components/ui/button';
export function UltrasoundViewer({
  showTools = false,
  tool,
  onTool,
  onDimensions,
  operator = false,
  canCapture = false,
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
  showTools?: boolean;
  tool: Tool;
  onTool: (tool: Tool) => void;
  onDimensions: (size: { width: number; height: number }) => void;
  operator?: boolean;
  canCapture?: boolean;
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
  const size = frozen
    ? { width: frozen.ultrasound.canvas.width, height: frozen.ultrasound.canvas.height }
    : dimensions;
  return (
    <div className="flex min-w-0 flex-col overflow-hidden rounded-lg border border-border bg-background text-foreground">
      <div className="flex items-center justify-between gap-2 bg-card px-3 py-2 text-xs">
        <strong>Ultrasound Feed{operator ? '' : ' (Operator)'}</strong>
        <span>{frozen ? 'Frozen frame' : stream ? 'LIVE' : 'No signal'}</span>
      </div>
      <div
        className="relative my-auto w-full"
        style={{ aspectRatio: size.width + '/' + size.height }}
      >
        <video
          ref={video}
          autoPlay
          playsInline
          muted
          className={'h-full w-full ' + (frozen ? 'invisible absolute' : '')}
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
        <AnnotationOverlay items={draft ? [...items, draft] : items} pointer={pointer} {...size} />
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
      <video ref={probeVideo} autoPlay muted playsInline className="hidden" aria-hidden="true" />
      {operator && canCapture && (
        <div className="flex gap-2 border-t border-border bg-card p-2">
          <Button size="xs" variant="secondary" disabled={!stream} onClick={freeze}>
            {frozen ? 'Resume feed' : 'Snapshot'}
          </Button>
          <span className="self-center text-xs text-muted-foreground">
            {frozen ? 'Captured frame ready to save' : 'Capture a key frame for this case'}
          </span>
        </div>
      )}
      {showTools && (
        <AnnotationToolbar
          tool={tool}
          onTool={onTool}
          text={text}
          onText={setText}
          frozen={Boolean(frozen)}
          onFreeze={freeze}
          onUndo={() => onCommand('undo')}
          onClear={() => onCommand('clear')}
          disabled={!canAnnotate || !stream || locked}
        />
      )}
      {error && (
        <p role="alert" className="p-3 text-sm text-destructive">
          {error}
        </p>
      )}
    </div>
  );
}
