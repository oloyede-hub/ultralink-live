'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';

import { AppLoading } from '@/components/common/loader';
import { useBootstrap } from '@/features/workspace/hooks/use-bootstrap';
import { isAuthenticationError } from '@/lib/axios';
import { SessionRetry } from '@/components/auth/session-retry';
import { useRestoreSession } from '@/hooks/useRestoreSession';

export function AppInitializer({ children }: { children: React.ReactNode }) {
  const router = useRouter();

  const { restoreSession } = useRestoreSession();
  const { bootstrap } = useBootstrap();

  const [loading, setLoading] = useState(true);
  const [failed, setFailed] = useState(false);
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    let mounted = true;

    async function initialize() {
      try {
        const authenticated = await restoreSession();
        if (!mounted) return;
        if (!authenticated) {
          router.replace('/login');
          return;
        }

        const result = await bootstrap();

        if (!mounted) {
          return;
        }

        switch (result) {
          case 'NO_WORKSPACE':
            router.replace('/onboarding');
            return;

          case 'PROFILE_INCOMPLETE':
            router.replace('/profile/setup');
            return;

          case 'READY':
            setLoading(false);
            return;
        }
      } catch (error) {
        console.error('Application initialization failed:', error);

        if (mounted) {
          if (isAuthenticationError(error)) router.replace('/login');
          else setFailed(true);
        }
      }
    }

    initialize();

    return () => {
      mounted = false;
    };
  }, [restoreSession, bootstrap, router, attempt]);

  if (failed)
    return (
      <SessionRetry
        onRetry={() => {
          setFailed(false);
          setAttempt((value) => value + 1);
        }}
      />
    );

  if (loading) {
    return <AppLoading message="Securing your workspace..." />;
  }

  return <>{children}</>;
}
