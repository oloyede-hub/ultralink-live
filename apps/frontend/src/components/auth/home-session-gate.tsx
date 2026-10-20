'use client';

import { useEffect, useState, type ReactNode } from 'react';
import { useRouter } from 'next/navigation';

import { AppLoading } from '@/components/common/loader';
import { SessionRetry } from '@/components/auth/session-retry';
import { useRestoreSession } from '@/hooks/useRestoreSession';

export function HomeSessionGate({ children }: { children: ReactNode }) {
  const router = useRouter();
  const { restoreSession } = useRestoreSession();
  const [status, setStatus] = useState<'checking' | 'public' | 'error'>('checking');
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    let mounted = true;

    async function checkSession() {
      try {
        const authenticated = await restoreSession();
        if (!mounted) return;

        if (authenticated) {
          router.replace('/bootstrap');
        } else {
          setStatus('public');
        }
      } catch {
        if (mounted) setStatus('error');
      }
    }

    void checkSession();
    return () => {
      mounted = false;
    };
  }, [restoreSession, router, attempt]);

  if (status === 'error') {
    return (
      <SessionRetry
        onRetry={() => {
          setStatus('checking');
          setAttempt((value) => value + 1);
        }}
      />
    );
  }

  if (status === 'checking') {
    return <AppLoading message="Checking your session..." />;
  }

  return <>{children}</>;
}
