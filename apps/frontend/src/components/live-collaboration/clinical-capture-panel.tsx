import { useState } from 'react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import { Label } from '@/components/ui/label';
import { api } from '@/lib/axios';
import { collaborationError } from '@/components/schedule-collaboration/collaboration.api';
import { frameBlob } from './capture-frame';
import { CapturedFrame } from './captured-frame';
import { AnnotationOverlay } from './annotation-overlay';
import { pixelDistance, type Annotation, type FramePair } from './annotation.types';
const labels = [
  'Gallbladder',
  'Liver',
  'Right kidney',
  'Pancreas',
  'Aorta',
  'IVC',
  'Spleen',
  'Other',
];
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
  const client = useQueryClient();
  const save = useMutation({
    mutationFn: async () => {
      const data = new FormData();
      data.append('requestId', pair.requestId);
      data.append(
        'metadata',
        JSON.stringify({
          capturedAt: pair.ultrasound.capturedAt,
          probeCapturedAt: pair.probe?.capturedAt,
          label,
          note,
          annotations: items,
        }),
      );
      data.append('frames', await frameBlob(pair.ultrasound), 'ultrasound.png');
      if (pair.probe) data.append('frames', await frameBlob(pair.probe), 'probe.png');
      return api.post(
        '/workspaces/' + workspaceId + '/live-sessions/' + sessionId + '/captures',
        data,
      );
    },
    onSuccess: () => {
      void client.invalidateQueries({ queryKey: ['clinical-captures', workspaceId, sessionId] });
      void client.invalidateQueries({ queryKey: ['clinical-case'] });
    },
  });
  const { width, height } = pair.ultrasound.canvas;
  return (
    <section className="space-y-3 rounded-lg border bg-card p-3 text-card-foreground">
      <h2 className="text-sm font-semibold">Frame Capture</h2>
      <div className="relative overflow-hidden rounded-md">
        <CapturedFrame frame={pair.ultrasound} />
        <AnnotationOverlay items={items} width={width} height={height} />
      </div>
      <p className="text-xs text-muted-foreground">
        {new Date(pair.ultrasound.capturedAt).toLocaleString()}
        <br />
        Browser video frame{pair.probe ? ' with probe-camera snapshot' : ''}
      </p>
      <fieldset disabled={!save.isIdle} className="space-y-2">
        <legend className="text-sm font-medium">Quick labels</legend>
        <div className="flex flex-wrap gap-1">
          {labels.map((value) => (
            <Button
              key={value}
              size="xs"
              variant={label === value ? 'primary' : 'secondary'}
              aria-pressed={label === value}
              onClick={() => setLabel(value)}
            >
              {value}
            </Button>
          ))}
        </div>
        <Label htmlFor="capture-note">Clinical note</Label>
        <Textarea
          id="capture-note"
          value={note}
          maxLength={500}
          onChange={(e) => setNote(e.target.value)}
          placeholder="Add a note about this finding..."
        />
        <p className="text-right text-xs text-muted-foreground">{note.length}/500</p>
      </fieldset>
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
          save.mutate();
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
