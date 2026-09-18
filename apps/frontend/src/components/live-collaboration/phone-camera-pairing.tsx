import Image from 'next/image';
import { Button } from '@/components/ui/button';
import { usePhonePairing } from '@/features/live-collaboration/hooks/use-phone-pairing';
export function PhoneCameraPairing({
  workspaceId,
  sessionId,
  onReady,
}: {
  workspaceId: string;
  sessionId: string;
  onReady?: (ready: boolean) => void;
}) {
  const { qr, expires, status, create, revoke } = usePhonePairing(workspaceId, sessionId, onReady);
  return (
    <div className="space-y-2 rounded-lg border p-3">
      <p className="text-xs font-semibold">Use a phone as the probe camera</p>
      <Button
        size="sm"
        variant="outline"
        disabled={create.isPending}
        onClick={() => create.mutate()}
      >
        Connect Phone Camera
      </Button>
      {qr && (
        <>
          <Image src={qr} width={180} height={180} alt="Scan to pair a probe camera" />
          <p className="text-[10px] text-muted-foreground">
            Scan once before {new Date(expires).toLocaleTimeString()}. Your phone must be able to
            reach this HTTPS site.
          </p>
        </>
      )}
      {status.data?.paired && (
        <>
          <p className="text-xs text-success">Phone paired. Its feed connects when you join.</p>
          <Button
            variant="outline"
            size="sm"
            disabled={revoke.isPending}
            onClick={() => revoke.mutate()}
          >
            Disconnect phone
          </Button>
        </>
      )}
      {(create.isError || revoke.isError || status.isError) && (
        <p role="alert" className="text-xs text-destructive">
          Unable to update phone pairing. Try again.
        </p>
      )}
    </div>
  );
}
