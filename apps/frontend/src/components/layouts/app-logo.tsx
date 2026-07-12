import Image from 'next/image';
import { cn } from '@/lib/utils';
import { APP_NAME, APP_SHORT_NAME, APP_TAGLINE } from '@/constants/app';

interface AppLogoProps {
  collapsed?: boolean;
  className?: string;
}

export function AppLogo({ collapsed = false, className }: AppLogoProps) {
  return (
    <div className={cn('flex items-center gap-3', className)}>
      {collapsed && (
        <Image
          src="/core/ultra-logo.jpg"
          alt={APP_SHORT_NAME}
          width={100}
          height={100}
          className="w-full"
          priority
        />
      )}

      {!collapsed && (
        <div className="leading-tight">
          <h1 className="text-sm font-semibold tracking-tight">{APP_NAME}</h1>

          <p className="text-xs text-muted-foreground">{APP_TAGLINE}</p>
        </div>
      )}
    </div>
  );
}
