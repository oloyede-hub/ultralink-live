'use client';

import { ShieldCheck } from 'lucide-react';

export function ProfileSetupHeader() {
  return (
    <header className="border-b border-border bg-background">
      <div className="page-container flex h-18 items-center justify-between">
        <div className="flex items-center gap-4">
          <div className="flex-center h-11 w-11 rounded-2xl bg-primary text-primary-foreground">
            <ShieldCheck className="h-5 w-5" />
          </div>

          <div className="space-y-0.5">
            <h1 className="font-heading text-lg font-semibold">Complete Your Profile</h1>

            <p className="text-sm text-muted-foreground">
              Help your team know who you are professionally.
            </p>
          </div>
        </div>

        <span className="text-sm font-medium text-muted-foreground">UltraLink</span>
      </div>
    </header>
  );
}
