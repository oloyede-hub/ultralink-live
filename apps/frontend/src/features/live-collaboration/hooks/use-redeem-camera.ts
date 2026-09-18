import { useEffect, useRef, useState } from 'react';
import { liveSessionApi } from '../api/live-session.api';
import type { PhonePairing } from '../types/capture.types';
export function useRedeemCamera() {
  const [pair, setPair] = useState<PhonePairing | null>(null),
    [error, setError] = useState('');
  const token = useRef('');
  const [pending, setPending] = useState(false);
  useEffect(() => {
    token.current ||= window.location.hash.slice(1);
    window.history.replaceState(null, '', window.location.pathname);
  }, []);
  const redeem = async () => {
    setPending(true);
    try {
      const data = await liveSessionApi.redeemPhone(token.current);
      setPair(data);
      token.current = '';
    } catch {
      setError('This camera link expired or was already used. Ask the operator for a new QR code.');
    } finally {
      setPending(false);
    }
  };
  return { pair, error, pending, redeem };
}
