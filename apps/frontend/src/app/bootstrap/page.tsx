'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';

import { useBootstrap } from '@/features/workspace/hooks/use-bootstrap';
import { SessionRetry } from '@/components/auth/session-retry';
import { useRestoreSession } from '@/hooks/useRestoreSession';
import { isAuthenticationError } from '@/lib/axios';
import { AppLoading } from '@/components/common/loader';
import { ONBOARDING_STEP } from '@/constants/app';

export default function BootstrapPage() {
  const router = useRouter();
  const { bootstrap } = useBootstrap();
  const { restoreSession } = useRestoreSession();
  const [failed, setFailed] = useState(false);
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    let mounted = true;

    async function runBootstrap() {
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
          case ONBOARDING_STEP.NO_WORKSPACE:
            router.replace('/onboarding');
            break;
          case ONBOARDING_STEP.PROFILE_INCOMPLETE:
            router.replace('/profile/setup');
            break;
          case ONBOARDING_STEP.READY:
            router.replace('/dashboard');
            break;
        }
      } catch (error) {
        console.error(error);

        if (mounted) {
          if (isAuthenticationError(error)) router.replace('/login');
          else setFailed(true);
        }
      }
    }

    runBootstrap();

    return () => {
      mounted = false;
    };
  }, [bootstrap, router, restoreSession, attempt]);

  if (failed)
    return (
      <SessionRetry
        onRetry={() => {
          setFailed(false);
          setAttempt((value) => value + 1);
        }}
      />
    );
  return <AppLoading message="Loading your workspace..." />;
}
