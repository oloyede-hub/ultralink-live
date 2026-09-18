import { useEffect, useRef } from 'react';
import { CheckCircle2, Circle } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import type { useMediaDevices } from '@/features/live-collaboration/hooks/use-media-devices';
import type { MediaKind } from '@/features/live-collaboration/types/media.types';
const names = {
  ultrasound: 'Ultrasound feed',
  probe: 'Probe camera',
  camera: 'Your camera (optional)',
  audio: 'Microphone',
};
export function DeviceSourceRow({
  devices,
  kind,
  level,
}: {
  devices: ReturnType<typeof useMediaDevices>;
  kind: MediaKind;
  level: number;
}) {
  const stream = devices.sources[kind],
    video = useRef<HTMLVideoElement>(null);
  useEffect(() => {
    const el = video.current;
    if (!el) return;
    el.srcObject = stream || null;
    if (stream) void el.play().catch(() => undefined);
    return () => {
      el.srcObject = null;
    };
  }, [stream]);
  const track = stream?.getTracks()[0],
    settings = track?.getSettings();
  const choices = devices.devices.filter(
    (device) => device.kind === (kind === 'audio' ? 'audioinput' : 'videoinput'),
  );
  return (
    <div className="space-y-2 border-b border-border py-3">
      <div className="flex items-start gap-2">
        {stream ? (
          <CheckCircle2 className="mt-0.5 size-4 shrink-0 text-success" />
        ) : (
          <Circle className="mt-0.5 size-4 shrink-0 text-muted-foreground" />
        )}
        <div className="min-w-0 flex-1">
          <Label htmlFor={'device-' + kind} className="text-xs font-semibold">
            {names[kind]}
          </Label>
          <p className="mt-1 truncate text-[10px] text-muted-foreground" title={track?.label}>
            {track?.label || 'Choose a source'}
          </p>
          {settings?.width && (
            <p className="mt-1 text-[10px] text-muted-foreground">
              {settings.width} x {settings.height}
              {settings.frameRate ? ' / ' + Math.round(settings.frameRate) + ' FPS' : ''}
            </p>
          )}
        </div>
        {kind !== 'audio' && stream && (
          <video
            ref={video}
            autoPlay
            muted
            playsInline
            className="aspect-video w-16 rounded-md bg-muted object-cover"
          />
        )}
      </div>
      {choices.length ? (
        <Select
          disabled={!!devices.pending}
          value={settings?.deviceId || ''}
          onValueChange={(id) => void devices.select(kind, id)}
        >
          <SelectTrigger id={'device-' + kind} className="h-8 text-xs">
            <SelectValue placeholder="Change source" />
          </SelectTrigger>
          <SelectContent>
            {choices.map((device, index) => (
              <SelectItem key={device.deviceId || index} value={device.deviceId || 'default'}>
                {device.label || 'Device ' + (index + 1)}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      ) : (
        <Button
          size="xs"
          variant="outline"
          className="w-full"
          disabled={!!devices.pending}
          onClick={() => void devices.select(kind)}
        >
          Enable {kind === 'audio' ? 'microphone' : 'camera'} access
        </Button>
      )}
      {kind === 'audio' && (
        <meter
          min={0}
          max={100}
          value={level}
          aria-label="Microphone input level"
          className="h-2 w-full"
        />
      )}
    </div>
  );
}
