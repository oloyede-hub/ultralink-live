'use client';
import { Button } from '@/components/ui/button';
import { useRedeemCamera } from '@/features/live-collaboration/hooks/use-redeem-camera';
import type { PhonePairing } from '@/features/live-collaboration/types/capture.types';
import { usePairedCamera } from '@/features/live-collaboration/hooks/use-paired-camera';
import { MediaTile } from './media-tile';
export function PhoneCameraPage() {
  const { pair, error, pending, redeem } = useRedeemCamera();
  return (
    <main className="collaboration-surface min-h-screen space-y-4 bg-background p-5 text-foreground">
      <h1 className="text-xl font-semibold">UltraLink Probe Camera</h1>
      {pair ? (
        <PairedCamera pair={pair} />
      ) : (
        <>
          <p className="text-sm">
            Share this phone&apos;s camera with the authorized participants in the paired session.
          </p>
          <Button disabled={pending} onClick={() => void redeem()}>
            Pair Camera
          </Button>
          {error && (
            <p role="alert" className="text-destructive">
              {error}
            </p>
          )}
        </>
      )}
    </main>
  );
}
function PairedCamera({ pair }: { pair: PhonePairing }) {
  const { devices, sharing, setSharing, connectionError, media, share } = usePairedCamera(pair);
  return (
    <div className="space-y-4">
      <MediaTile title="Phone probe camera" stream={devices.sources.probe} muted />
      {sharing ? (
        <Button
          variant="destructive"
          onClick={() => {
            setSharing(false);
            devices.stop();
          }}
        >
          Stop Sharing
        </Button>
      ) : (
        <Button onClick={() => void share()}>Enable Camera and Share</Button>
      )}
      <p className="text-sm">{sharing ? media.state : 'Ready to share'} - Camera-only access</p>
      <p className="text-xs text-muted-foreground">
        Keep this page open. Access expires at {new Date(pair.expiresAt).toLocaleTimeString()}.
      </p>
      {(connectionError || media.error || devices.error) && (
        <p role="alert" className="text-destructive">
          {connectionError || media.error || devices.error}
        </p>
      )}
    </div>
  );
}
