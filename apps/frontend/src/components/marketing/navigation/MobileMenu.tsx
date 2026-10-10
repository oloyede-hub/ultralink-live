'use client';
import { useState } from 'react';
import Link from 'next/link';
import { Menu } from 'lucide-react';
import {
  Sheet,
  SheetContent,
  SheetTrigger,
  SheetTitle,
  SheetDescription,
} from '@/components/ui/sheet';
import { Button } from '@/components/ui/button';
import { navigation } from '@/data/navigation';
import { Logo } from './Logo';
export function MobileMenu() {
  const [open, setOpen] = useState(false);
  return (
    <Sheet open={open} onOpenChange={setOpen}>
      <SheetTrigger asChild>
        <Button aria-label="Open navigation" variant="ghost" size="icon" className="lg:hidden">
          <Menu className="size-5" />
        </Button>
      </SheetTrigger>
      <SheetContent
        side="right"
        className="marketing-site flex w-80 max-w-full flex-col overflow-y-auto p-6"
      >
        <SheetTitle className="sr-only">UltraLink Live navigation</SheetTitle>
        <SheetDescription className="sr-only">
          Explore the platform, sign in or request a demo.
        </SheetDescription>
        <div className="mt-10">
          <Logo />
          <nav aria-label="Mobile navigation" className="mt-8 flex flex-col gap-2">
            {navigation.map((item) => (
              <Link
                key={item.href}
                href={item.href}
                onClick={() => setOpen(false)}
                className="rounded-lg px-4 py-3 hover:bg-muted"
              >
                {item.title}
              </Link>
            ))}
          </nav>
        </div>
        <div className="mt-auto space-y-3">
          <Button asChild variant="outline" className="w-full">
            <Link href="/login" onClick={() => setOpen(false)}>
              Sign In
            </Link>
          </Button>
          <Button
            asChild
            className="w-full bg-[var(--brand-button)] text-white hover:bg-[var(--brand-button-hover)]"
          >
            <a
              href="mailto:buorecode@gmail.com?subject=UltraLink%20Live%20Demo%20Request"
              onClick={() => setOpen(false)}
            >
              Request a Demo
            </a>
          </Button>
        </div>
      </SheetContent>
    </Sheet>
  );
}
