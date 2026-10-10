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
        'landing-nav fixed inset-x-0 top-0 z-50 text-foreground transition-all duration-300',
        scrolled
          ? 'border-b border-border bg-background/95 backdrop-blur-xl shadow-sm'
          : 'bg-background/70 backdrop-blur-sm',
      )}
    >
      <Container className="lg:max-w-[1536px]">
        <div className="flex h-20 items-center justify-between">
          <Logo />

          <NavLinks />

          <div className="hidden items-center gap-3 lg:flex">
            <Button
              variant="outline"
              className="border-border bg-card/80 text-foreground hover:bg-accent"
              asChild
            >
              <Link href={'/login'}>Sign In</Link>
            </Button>

            <Button
              asChild
              className="bg-[var(--brand-button)] text-white hover:bg-[var(--brand-button-hover)]"
            >
              <a href="mailto:buorecode@gmail.com?subject=UltraLink%20Live%20Demo%20Request">
                Request a Demo
              </a>
            </Button>
          </div>

          <MobileMenu />
        </div>
      </Container>
    </header>
  );
}
