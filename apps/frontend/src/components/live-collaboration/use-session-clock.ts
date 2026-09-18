import { useEffect, useState } from 'react';
export function useSessionClock(startedAt: string | null, endedAt: string | null) {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    if (!startedAt || endedAt) return;
    const timer = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(timer);
  }, [startedAt, endedAt]);
  const seconds = startedAt
    ? Math.max(
        0,
        Math.floor(
          ((endedAt ? new Date(endedAt).getTime() : now) - new Date(startedAt).getTime()) / 1000,
        ),
      )
    : 0;
  return [Math.floor(seconds / 3600), Math.floor(seconds / 60) % 60, seconds % 60]
    .map((n) => String(n).padStart(2, '0'))
    .join(':');
}
