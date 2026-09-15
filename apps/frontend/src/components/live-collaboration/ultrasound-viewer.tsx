'use client';
import { useEffect, useRef, useState } from 'react';
import type { Annotation, FramePair, Point, Tool } from './annotation.types';
import { normalizedPoint } from './annotation.types';
import { AnnotationOverlay } from './annotation-overlay';
import { AnnotationToolbar } from './annotation-toolbar';
import { CapturedFrame } from './captured-frame';
import { captureFrame } from './capture-frame';
import { Button } from '@/components/ui/button';
export function UltrasoundViewer({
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
  const [tool, setTool] = useState<Tool>('pointer'),
    [text, setText] = useState('');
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
    <div className="overflow-hidden rounded-lg border border-slate-700 bg-black text-slate-100">
      <div className="flex items-center justify-between gap-2 bg-slate-900 px-3 py-2 text-xs">
        <strong>Ultrasound Feed</strong>
        <span>
          {frozen ? 'Frozen browser frame' : stream ? 'Live video' : 'Waiting for ultrasound'}
        </span>
      </div>
      <div className="relative w-full" style={{ aspectRatio: size.width + '/' + size.height }}>
        <video
          ref={video}
          autoPlay
          playsInline
          muted
          className={'h-full w-full ' + (frozen ? 'invisible absolute' : '')}
          onLoadedMetadata={() => {
            if (video.current?.videoWidth)
              setDimensions({ width: video.current.videoWidth, height: video.current.videoHeight });
          }}
        />
        {frozen && <CapturedFrame frame={frozen.ultrasound} />}
        {!stream && !frozen && (
          <p className="absolute inset-0 grid place-items-center text-sm text-slate-400">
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
      {canAnnotate && (
        <AnnotationToolbar
          tool={tool}
          onTool={setTool}
          text={text}
          onText={setText}
          frozen={Boolean(frozen)}
          onFreeze={freeze}
          onUndo={() => onCommand('undo')}
          onClear={() => onCommand('clear')}
          disabled={!stream || locked}
        />
      )}
      {error && (
        <p role="alert" className="p-3 text-sm text-red-300">
          {error}
        </p>
      )}
    </div>
  );
}
