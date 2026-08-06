'use client';

import { useEffect, useState } from 'react';

import { useRouter, usePathname } from 'next/navigation';

import { useBootstrap } from '@/features/workspace';
import { useRestoreSession } from '@/hooks/useRestoreSession';
import { AppLoading } from '@/components/common/loader';

export function AppInitializer({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const pathname = usePathname();

  const { restoreSession } = useRestoreSession();

  const { bootstrap } = useBootstrap();

  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function initialize() {
      /**
       * Don't bootstrap auth pages
       */
      if (
        pathname.startsWith('/login') ||
        pathname.startsWith('/register') ||
        pathname.startsWith('/forgot-password')
      ) {
        setLoading(false);
        return;
      }

      const authenticated = await restoreSession();

      if (!authenticated) {
        router.replace('/login');
        return;
      }

      await bootstrap();

      setLoading(false);
    }

    initialize();
  }, [bootstrap, pathname, restoreSession, router]);

  if (loading) {
    return <AppLoading message="Securing application workspace..." />;
  }

  return children;
}
