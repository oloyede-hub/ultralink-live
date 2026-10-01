'use client';

import Link from 'next/link';
import { Menu } from 'lucide-react';
import { Sheet, SheetContent, SheetTrigger } from '@/components/ui/sheet';
import { Button } from '@/components/ui/button';
import { navigation } from '@/data/navigation';
import Image from 'next/image';
import { useMediaQuery } from '@/hooks/useMediaQuery';
import { useRouter } from 'next/navigation';

export function MobileMenu(): React.JSX.Element {
  const isDesktop = useMediaQuery('(min-width: 1024px)');
  const router = useRouter();

  const imageSize = isDesktop ? 64 : 56;

  const handleLinkClick = () => {
    const sheetContent = document.querySelector('.sheet-content');
    if (sheetContent) {
      sheetContent.classList.remove('open');
    }
  };

  const handlleLoginClick = () => {
    handleLinkClick();
    router.replace('/login');
  };
  return (
    <Sheet>
      <SheetTrigger asChild>
        <Button variant="ghost" size="icon" className="lg:hidden">
          <Menu className="size-5" />
        </Button>
      </SheetTrigger>

      <SheetContent side="right" className="flex w-80 flex-col p-6">
        <div className="mt-10 space-y-6 ">
          <div className="flex items-center gap-3">
            <Image
              src={'/core/screen.png'}
              alt={'logo'}
              width={imageSize}
              height={imageSize}
              className="shrink-0 rounded-md my-1"
            />
            <div>
              <h2 className="text-lg font-semibold">UltraLink</h2>
              <p className="text-xs text-muted-foreground">Healthcare Intelligence Platform</p>
            </div>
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
          <Button onClick={handlleLoginClick} variant="outline" className="w-full">
            Sign In
          </Button>

          <Button className="w-full">Book Demo</Button>
        </div>
      </SheetContent>
    </Sheet>
  );
}
