'use client';

import Image from 'next/image';
import { useMediaQuery } from '@/hooks/useMediaQuery';

interface AuthHeaderProps {
  readonly title: string;
  readonly description: string;
}

export function AuthHeader({ title, description }: AuthHeaderProps) {
  const isLargeScreen = useMediaQuery('(min-width: 1024px)');
  const imageSize = isLargeScreen ? 64 : 56;

  return (
    <header className="space-y-1 text-center">
      <div className="flex w-full items-center justify-center pb-4">
        <Image
          src="/core/screen.png"
          alt="UltraLink logo"
          width={imageSize}
          height={imageSize}
          sizes="(min-width: 1024px) 64px, 56px"
          className="h-14 w-14 shrink-0 rounded-md lg:h-16 lg:w-16"
        />
      </div>
      <h1 className="text-3xl font-bold tracking-tight">{title}</h1>

      <p className="text-muted-foreground">{description}</p>
    </header>
  );
}
