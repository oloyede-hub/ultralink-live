import { useEffect, useState } from 'react';
import { useMutation, useQuery } from '@tanstack/react-query';
import QRCode from 'qrcode';
import { liveSessionApi } from '../api/live-session.api';
export function usePhonePairing(
  workspaceId: string,
  sessionId: string,
  onReady?: (ready: boolean) => void,
) {
  const [qr, setQr] = useState(''),
    [expires, setExpires] = useState('');
  const status = useQuery({
    queryKey: ['phone-pairing', workspaceId, sessionId],
    queryFn: () => liveSessionApi.phoneStatus(workspaceId, sessionId),
    refetchInterval: 15000,
  });
  useEffect(() => onReady?.(Boolean(status.data?.paired)), [status.data?.paired, onReady]);
  const create = useMutation({
    mutationFn: async () => {
      const data = await liveSessionApi.createPhone(workspaceId, sessionId);
      const link = window.location.origin + '/live-camera#' + data.token;
      setQr(await QRCode.toDataURL(link));
      setExpires(data.expiresAt);
    },
    onSuccess: () => void status.refetch(),
  });
  const revoke = useMutation({
    mutationFn: () => liveSessionApi.revokePhone(workspaceId, sessionId),
    onSuccess: () => {
      setQr('');
      void status.refetch();
    },
  });
  return { qr, expires, status, create, revoke };
}
