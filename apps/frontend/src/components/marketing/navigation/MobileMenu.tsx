'use client';

import Link from 'next/link';
import { Menu } from 'lucide-react';
import { Sheet, SheetContent, SheetTrigger } from '@/components/ui/sheet';
import { Button } from '@/components/ui/button';
import { navigation } from '@/data/navigation';

export function MobileMenu(): React.JSX.Element {
  return (
    <Sheet>
      <SheetTrigger asChild>
        <Button variant="ghost" size="icon" className="lg:hidden">
          <Menu className="size-5" />
        </Button>
      </SheetTrigger>

      <SheetContent side="right" className="flex w-80 flex-col">
        <div className="mt-10 space-y-6">
          <div>
            <h2 className="text-lg font-semibold">UltraLink</h2>

            <p className="text-sm text-muted-foreground">Healthcare Intelligence Platform</p>
          </div>

          <nav className="flex flex-col gap-2">
            {navigation.map((item) => (
              <Link
                key={item.href}
                href={item.href}
                className="rounded-lg px-4 py-3 transition-colors hover:bg-muted"
              >
                {item.title}
              </Link>
            ))}
          </nav>
        </div>

        <div className="mt-auto space-y-3">
          <Button variant="outline" className="w-full">
            Sign In
          </Button>

          <Button className="w-full">Book Demo</Button>
        </div>
      </SheetContent>
    </Sheet>
  );
}
