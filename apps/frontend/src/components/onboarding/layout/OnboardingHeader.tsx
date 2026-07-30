'use client';

import Link from 'next/link';
import { CircleHelp, ShieldCheck } from 'lucide-react';

import { Button } from '@/components/ui/button';

export function OnboardingHeader() {
  return (
    <header className="sticky top-0 z-50 border-b border-border/50 bg-background/80 backdrop-blur-xl">
      <div className="mx-auto flex h-18 max-w-7xl items-center justify-between px-6">
        {/* Logo */}

        <Link href="/" className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-primary text-primary-foreground font-bold text-lg shadow-sm">
            U
          </div>

          <div>
            <h1 className="text-lg font-semibold tracking-tight">UltraLink</h1>

            <p className="text-xs text-muted-foreground">Clinical Collaboration Platform</p>
          </div>
        </Link>

        {/* Navigation */}

        <nav className="hidden items-center gap-8 lg:flex">
          <Link
            href="#"
            className="text-sm text-muted-foreground transition-colors hover:text-foreground"
          >
            Platform
          </Link>

          <Link
            href="#"
            className="text-sm text-muted-foreground transition-colors hover:text-foreground"
          >
            Security
          </Link>

          <Link
            href="#"
            className="text-sm text-muted-foreground transition-colors hover:text-foreground"
          >
            Documentation
          </Link>
        </nav>

        {/* Right */}

        <div className="flex items-center gap-3">
          <Button variant="ghost" size="icon">
            <CircleHelp className="size-5" />
          </Button>

          <Button variant="ghost" size="icon">
            <ShieldCheck className="size-5" />
          </Button>
        </div>
      </div>
    </header>
  );
}
