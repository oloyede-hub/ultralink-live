'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';

import { AppLoading } from '@/components/common/loader';
import { useBootstrap } from '@/features/workspace/hooks/use-bootstrap';
import { useRestoreSession } from '@/hooks/useRestoreSession';

export function AppInitializer({ children }: { children: React.ReactNode }) {
  console.log('🔥 AppInitializer mounted');
  const router = useRouter();

  const { restoreSession } = useRestoreSession();
  const { bootstrap } = useBootstrap();

  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let mounted = true;

    async function initialize() {
      try {
        console.log('🔐 Starting session restoration');
        const authenticated = await restoreSession();
        console.log('🔐 Authenticated:', authenticated);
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
          router.replace('/login');
        }
      }
    }

    initialize();

    return () => {
      mounted = false;
    };
  }, [restoreSession, bootstrap, router]);

  if (loading) {
    return <AppLoading message="Securing your workspace..." />;
  }

  return <>{children}</>;
}
