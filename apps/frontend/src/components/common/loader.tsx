'use client';

import * as React from 'react';
import Image from 'next/image';
import { cn } from '@/lib/utils';
import { APP_NAME } from '@/constants/app';

interface AppLoadingProps {
  readonly message?: string;
  readonly className?: string;
}

export function AppLoading({
  message = 'Securing application workspace...',
  className,
}: AppLoadingProps): React.JSX.Element {
  return (
    <div
      className={cn(
        'fixed inset-0 z-50 flex flex-col items-center justify-center bg-black px-6 text-white select-none',
        className,
      )}
      role="alert"
      aria-busy="true"
      aria-live="polite"
    >
      <div
        className="absolute size-90 rounded-full bg-linear-to-tr from-purple-600/20 via-sky-500/10 to-transparent blur-3xl animate-[ambient-breath_4s_infinite_ease-in-out]"
        aria-hidden="true"
      />

      <div className="relative flex flex-col items-center space-y-8 text-center max-w-sm animate-in fade-in zoom-in-95 duration-500 ease-out">
        <div className="relative flex items-center justify-center size-36 rounded-2xl bg-neutral-900/40 border border-neutral-800/60 shadow-2xl backdrop-blur-md overflow-hidden p-4 animate-[logo-breath_3s_infinite_ease-in-out]">
          <div className="absolute inset-0 bg-linear-to-tr from-purple-500/10 via-transparent to-sky-400/10" />

          <Image
            src="/core/loader.png"
            alt={`${APP_NAME} Brand Logo`}
            width={120}
            height={120}
            className="object-contain drop-shadow-[0_0_20px_rgba(56,189,248,0.35)]"
            priority
          />
        </div>

        <div className="space-y-1">
          <h1 className="text-2xl font-bold tracking-[0.25em] uppercase text-white">
            {APP_NAME || 'UltraLink'}
          </h1>
          <p className="text-[11px] font-semibold tracking-[0.45em] uppercase text-sky-400">Live</p>
        </div>

        <div className="w-48 space-y-3 pt-2">
          <div
            className="h-0.75 w-full overflow-hidden rounded-full bg-neutral-900"
            aria-hidden="true"
          >
            <div className="h-full w-1/2 rounded-full bg-linear-to-r from-purple-500 via-sky-400 to-sky-300 animate-[infinite-loading_1.5s_infinite_ease-in-out]" />
          </div>
          <p className="text-[10px] font-medium tracking-wide text-neutral-500 animate-pulse">
            {message}
          </p>
        </div>
      </div>
    </div>
  );
}
