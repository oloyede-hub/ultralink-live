import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { CaptureFields } from './capture-fields';
import { useSaveCapture } from '@/features/live-collaboration/hooks/use-session-captures';
import { collaborationError } from '@/features/live-collaboration/lib/collaboration.utils';
import { CapturedFrame } from './captured-frame';
import { AnnotationOverlay } from './annotation-overlay';
import {
  pixelDistance,
  type Annotation,
  type FramePair,
} from '@/features/live-collaboration/types/annotation.types';
export function ClinicalCapturePanel({
  pair,
  items,
  workspaceId,
  sessionId,
  enabled,
  onLock,
}: {
  pair: FramePair;
  items: Annotation[];
  workspaceId: string;
  sessionId: string;
  enabled: boolean;
  onLock: () => void;
}) {
  const [label, setLabel] = useState(''),
    [note, setNote] = useState('');
  const save = useSaveCapture(workspaceId, sessionId);
  const { width, height } = pair.ultrasound.canvas;
  return (
    <section className="clinical-paper space-y-3 rounded-lg border border-border bg-card p-3 text-card-foreground">
      <h2 className="text-sm font-semibold">Frame Capture</h2>
      <div className="relative max-w-32 overflow-hidden rounded-md">
        <CapturedFrame frame={pair.ultrasound} />
        <AnnotationOverlay items={items} width={width} height={height} />
      </div>
      <p className="text-xs text-muted-foreground">
        {new Date(pair.ultrasound.capturedAt).toLocaleString()}
        <br />
        Browser video frame{pair.probe ? ' with probe-camera snapshot' : ''}
      </p>
      <CaptureFields
        label={label}
        note={note}
        onLabel={setLabel}
        onNote={setNote}
        disabled={!save.isIdle}
      />
      {items.some((item) => item.type === 'measure') && (
        <div className="space-y-1 text-xs">
          <h3 className="font-semibold">Measurements (uncalibrated)</h3>
          {items
            .filter((item) => item.type === 'measure')
            .map((item, i) => (
              <p key={item.id}>
                {i + 1}. {pixelDistance(item.points, width, height).toFixed(1)} pixels
              </p>
            ))}
        </div>
      )}
      {save.error && (
        <p role="alert" className="text-sm text-destructive">
          {collaborationError(save.error)}
        </p>
      )}
      <Button
        className="w-full"
        disabled={!enabled || save.isPending || save.isSuccess}
        onClick={() => {
          onLock();
          save.mutate({ pair, items, label, note });
        }}
      >
        {save.isSuccess ? 'Saved to Clinical Case' : save.isPending ? 'Saving...' : 'Save to Case'}
      </Button>
      <p className="text-xs text-muted-foreground">
        Frozen-frame annotations are saved with this capture. Resume live to share annotations with
        the operator.
      </p>
    </section>
  );
}
