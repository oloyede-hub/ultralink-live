import { useEffect, useState, type ReactNode } from 'react';
import { Headphones, Wifi } from 'lucide-react';
import { Card } from '@/components/shared/Card/card';
import { Button } from '@/components/ui/button';
import { DeviceSourceRow } from './device-source-row';
import type { useMediaDevices } from '@/features/live-collaboration/hooks/use-media-devices';
export function DevicePreflight({
  devices,
  operator,
  connected,
  onJoin,
  pending,
  phone,
  phoneReady = false,
  settings = false,
  embedded = false,
}: {
  devices: ReturnType<typeof useMediaDevices>;
  operator: boolean;
  connected: boolean;
  onJoin: () => void;
  pending: boolean;
  phone?: ReactNode;
  phoneReady?: boolean;
  settings?: boolean;
  embedded?: boolean;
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
    <Card
      variant="outline"
      className={embedded ? 'space-y-3 border-0 bg-transparent p-0 shadow-none' : 'space-y-3 p-3'}
    >
      {!embedded && (
        <div>
          <h2 className="text-base font-semibold">
            {settings ? 'Device settings' : 'Ready to collaborate?'}
          </h2>
          <p className="mt-1 text-xs text-muted-foreground">
            {settings
              ? 'Change the devices used in this session.'
              : 'Check your devices before joining.'}
          </p>
        </div>
      )}
      <div>
        {kinds.map((kind) => (
          <DeviceSourceRow key={kind} devices={devices} kind={kind} level={level} />
        ))}
      </div>
      {phone && (
        <details className="text-xs">
          <summary className="cursor-pointer py-2 font-medium">
            Use a phone camera{phoneReady ? ' (Connected)' : ''}
          </summary>
          <div className="pt-2">{phone}</div>
        </details>
      )}
      <Button
        variant="outline"
        size="sm"
        leftIcon={<Headphones />}
        onClick={() => void testSpeaker()}
      >
        {speaker ? 'Play speaker test again' : 'Test speaker'}
      </Button>
      <p className="flex items-center gap-2 text-xs">
        <Wifi className="size-4 text-muted-foreground" />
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
