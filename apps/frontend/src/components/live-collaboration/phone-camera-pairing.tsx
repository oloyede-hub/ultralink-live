import Image from 'next/image';
import { useEffect, useState } from 'react';
import { useMutation, useQuery } from '@tanstack/react-query';
import QRCode from 'qrcode';
import { Button } from '@/components/ui/button';
import { api } from '@/lib/axios';
export function PhoneCameraPairing({
  workspaceId,
  sessionId,
  onReady,
}: {
  workspaceId: string;
  sessionId: string;
  onReady?: (ready: boolean) => void;
}) {
  const [qr, setQr] = useState(''),
    [expires, setExpires] = useState('');
  const root = '/workspaces/' + workspaceId + '/live-sessions/' + sessionId + '/media/phone';
  const status = useQuery({
    queryKey: ['phone-pairing', workspaceId, sessionId],
    queryFn: () => api.get<{ paired: boolean }>(root).then((r) => r.data),
    refetchInterval: 15000,
  });
  useEffect(() => onReady?.(Boolean(status.data?.paired)), [status.data?.paired, onReady]);
  const create = useMutation({
    mutationFn: async () => {
      const { data } = await api.post<{ token: string; expiresAt: string }>(root);
      const link = window.location.origin + '/live-camera#' + data.token;
      setQr(await QRCode.toDataURL(link));
      setExpires(data.expiresAt);
    },
    onSuccess: () => void status.refetch(),
  });
  const revoke = useMutation({
    mutationFn: () => api.delete(root),
    onSuccess: () => {
      setQr('');
      void status.refetch();
    },
  });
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
