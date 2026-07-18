'use client';

import { cn } from '@/lib/utils';

import { Container } from '../layout';
import { Logo } from './Logo';
import { MobileMenu } from './MobileMenu';
import { NavLinks } from './NavLinks';
import { useScrolled } from '@/hooks/useScroll';
import { Button } from '@/components/ui/button';
import Link from 'next/link';

export function Navbar(): React.JSX.Element {
  const scrolled = useScrolled();

  return (
    <header
      className={cn(
        'fixed inset-x-0 top-0 z-50 transition-all duration-300',
        scrolled
          ? 'border-b border-border/40 bg-background/80 backdrop-blur-xl shadow-sm'
          : 'bg-transparent',
      )}
    >
      <Container>
        <div className="flex h-20 items-center justify-between">
          <Logo />

          <NavLinks />

          <div className="hidden items-center gap-3 lg:flex">
            <Button variant="ghost" asChild>
              <Link href={'/login'}>Sign In</Link>
            </Button>

            <Button>Book Demo</Button>
          </div>

          <MobileMenu />
        </div>
      </Container>
    </header>
  );
}
