'use client';

import * as React from 'react';
import Image from 'next/image';

import { cn } from '@/lib/utils';
import { APP_NAME } from '@/constants/app';

interface AppLoadingProps {
  readonly message?: string;
  readonly status?: string;
  readonly className?: string;
}

export function AppLoading({
  message = 'Preparing your experience...',
  status = 'Establishing secure connection',
  className,
}: AppLoadingProps): React.JSX.Element {
  return (
    <div
      role="alert"
      aria-busy="true"
      aria-live="polite"
      className={cn('fixed inset-0 z-50 flex-center bg-background px-6', className)}
    >
      <div className="flex w-full max-w-sm flex-col items-center text-center">
        <div className="mb-10">
          <Image
            src="/core/screen.png"
            alt={APP_NAME}
            width={120}
            height={120}
            priority
            className="animate-[logo-breath_3s_infinite_ease-in-out]"
          />
        </div>

        <div className="space-y-2">
          <h2 className="text-xl font-semibold tracking-tight text-foreground">{message}</h2>

          <div className="mx-auto mt-5 h-1 w-56 overflow-hidden rounded-full bg-muted">
            <div className="h-full w-1/3 rounded-full bg-primary animate-[infinite-loading_1.6s_linear_infinite]" />
          </div>

          <p className="pt-2 text-xs text-muted-foreground">{status}</p>
        </div>
      </div>
    </div>
  );
}
