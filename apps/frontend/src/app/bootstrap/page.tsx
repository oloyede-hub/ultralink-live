'use client';

import { useEffect } from 'react';

import { useBootstrap } from '@/features/workspace/hooks/use-bootstrap';

export default function BootstrapPage() {
  const { bootstrap } = useBootstrap();

  useEffect(() => {
    bootstrap();
  }, [bootstrap]);

  return null;
}
