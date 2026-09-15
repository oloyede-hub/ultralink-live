import { useEffect, useState, type ReactNode } from 'react';
import { CheckCircle2, Headphones } from 'lucide-react';
import { Card } from '@/components/shared/Card/card';
import { Button } from '@/components/ui/button';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Label } from '@/components/ui/label';
import type { useMediaDevices } from './use-media-devices';
export function DevicePreflight({
  devices,
  operator,
  connected,
  onJoin,
  pending,
  phone,
  phoneReady = false,
  settings = false,
}: {
  devices: ReturnType<typeof useMediaDevices>;
  operator: boolean;
  connected: boolean;
  onJoin: () => void;
  pending: boolean;
  phone?: ReactNode;
  phoneReady?: boolean;
  settings?: boolean;
}) {
  const [speaker, setSpeaker] = useState(false),
    [level, setLevel] = useState(0);
  useEffect(() => {
    const stream = devices.sources.audio;
    if (!stream) return;
    const context = new AudioContext(),
      analyser = context.createAnalyser();
    context.createMediaStreamSource(stream).connect(analyser);
    const samples = new Uint8Array(analyser.fftSize);
    const timer = setInterval(() => {
      analyser.getByteTimeDomainData(samples);
      setLevel(
        Math.min(
          100,
          Math.sqrt(samples.reduce((sum, x) => sum + (x - 128) ** 2, 0) / samples.length) * 8,
        ),
      );
    }, 150);
    return () => {
      clearInterval(timer);
      void context.close();
    };
  }, [devices.sources.audio]);
  const testSpeaker = async () => {
    const context = new AudioContext(),
      osc = context.createOscillator(),
      gain = context.createGain();
    gain.gain.value = 0.08;
    osc.connect(gain).connect(context.destination);
    osc.start();
    osc.stop(context.currentTime + 0.3);
    osc.onended = () => {
      void context.close();
    };
    setSpeaker(true);
  };
  const kinds = operator
    ? (['ultrasound', 'probe', 'camera', 'audio'] as const)
    : (['camera', 'audio'] as const);
  return (
    <Card variant="outline" className="space-y-4 p-4">
      <div>
        <h2 className="text-base font-semibold">
          {settings ? 'Device settings' : 'Prepare for Live Session'}
        </h2>
        <p className="mt-1 text-xs text-muted-foreground">
          {settings
            ? 'Change the devices used in this session.'
            : 'Check your devices before joining.'}
        </p>
      </div>
      {kinds.map((kind) => (
        <div key={kind} className="space-y-2 border-b pb-3">
          <Label htmlFor={'device-' + kind} className="flex items-center gap-2">
            {devices.sources[kind] && <CheckCircle2 className="size-4 text-success" />}
            {kind === 'audio'
              ? 'Microphone'
              : kind === 'ultrasound'
                ? 'Ultrasound feed'
                : kind === 'probe'
                  ? 'Probe camera'
                  : 'Your camera (optional)'}
          </Label>
          <Select
            disabled={Boolean(devices.pending)}
            value={devices.sources[kind]?.getTracks()[0]?.getSettings().deviceId || ''}
            onValueChange={(id) => void devices.select(kind, id)}
          >
            <SelectTrigger id={'device-' + kind}>
              <SelectValue placeholder="Choose source" />
            </SelectTrigger>
            <SelectContent>
              {devices.devices
                .filter(
                  (device) => device.kind === (kind === 'audio' ? 'audioinput' : 'videoinput'),
                )
                .map((device, index) => (
                  <SelectItem key={device.deviceId || index} value={device.deviceId || 'default'}>
                    {device.label || 'Device ' + (index + 1)}
                  </SelectItem>
                ))}
            </SelectContent>
          </Select>
          {!devices.devices.some(
            (device) => device.kind === (kind === 'audio' ? 'audioinput' : 'videoinput'),
          ) && (
            <Button variant="outline" size="sm" onClick={() => void devices.select(kind)}>
              Enable {kind === 'audio' ? 'microphone' : 'camera'} access
            </Button>
          )}
          {devices.sources[kind] && (
            <p className="text-[10px] text-muted-foreground">
              {kind === 'audio'
                ? 'Microphone connected'
                : (() => {
                    const settings = devices.sources[kind]!.getVideoTracks()[0].getSettings();
                    return [
                      settings.width && settings.height
                        ? settings.width + ' x ' + settings.height
                        : null,
                      settings.frameRate ? Math.round(settings.frameRate) + ' FPS' : null,
                    ]
                      .filter(Boolean)
                      .join(' - ');
                  })()}
            </p>
          )}
          {kind === 'audio' && (
            <meter
              min={0}
              max={100}
              value={level}
              aria-label="Microphone input level"
              className="w-full"
            />
          )}
        </div>
      ))}
      {phone}
      <Button
        variant="outline"
        size="sm"
        leftIcon={<Headphones />}
        onClick={() => void testSpeaker()}
      >
        {speaker ? 'Play speaker test again' : 'Test speaker'}
      </Button>
      <p className="text-xs">
        Network:{' '}
        <span className={connected ? 'text-success' : 'text-destructive'}>
          {connected ? 'Signaling connected' : 'Disconnected'}
        </span>
      </p>
      {devices.error && (
        <p role="alert" className="text-xs text-destructive">
          {devices.error}
        </p>
      )}
      <Button
        className="w-full"
        disabled={
          !settings &&
          (pending ||
            !connected ||
            !devices.sources.audio ||
            (operator &&
              (!devices.sources.ultrasound || (!devices.sources.probe && !phoneReady))) ||
            !speaker)
        }
        onClick={onJoin}
      >
        {settings ? 'Done' : pending ? 'Joining...' : 'Join Collaboration'}
      </Button>
      <p className="text-[10px] text-muted-foreground">
        Ultrasound uses a browser-visible capture device. Camera access requires HTTPS or localhost.
      </p>
    </Card>
  );
}
