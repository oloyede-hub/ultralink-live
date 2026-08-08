'use client';

import { useEffect } from 'react';
import { useRouter } from 'next/navigation';

import { useBootstrap } from '@/features/workspace/hooks/use-bootstrap';

export default function BootstrapPage() {
  const router = useRouter();
  const { bootstrap } = useBootstrap();

  useEffect(() => {
    let mounted = true;

    async function runBootstrap() {
      try {
        const result = await bootstrap();

        if (!mounted) {
          return;
        }

        switch (result) {
          case 'NO_WORKSPACE':
            router.replace('/onboarding');
            break;
          case 'PROFILE_INCOMPLETE':
            router.replace('/profile/setup');
            break;
          case 'READY':
            router.replace('/dashboard');
            break;
        }
      } catch (error) {
        console.error(error);

        if (mounted) {
          router.replace('/login');
        }
      }
    }

    runBootstrap();

    return () => {
      mounted = false;
    };
  }, [bootstrap, router]);

  return null;
}
