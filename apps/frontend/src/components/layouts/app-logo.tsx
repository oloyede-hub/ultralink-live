import Image from 'next/image';
import { cn } from '@/lib/utils';
import { APP_NAME, APP_SHORT_NAME, APP_TAGLINE } from '@/constants/app';

interface AppLogoProps {
  collapsed?: boolean;
  className?: string;
}

export function AppLogo({ collapsed = false, className }: AppLogoProps) {
  return (
    <div className={cn('flex justify-center items-center gap-3', className)}>
      {collapsed && (
        <Image
          src="/core/logo-oollapse.png"
          // src="/core/loader.png"
          alt={APP_SHORT_NAME}
          width={100}
          height={100}
          className="w-full"
          priority
        />
      )}

      {!collapsed && (
        <div className="flex items-center flex-col leading-tight">
          <Image
            src="/core/loader.png"
            alt={APP_SHORT_NAME}
            width={60}
            height={60}
            className="w-full"
            priority
          />
          <p className="text-xs text-muted-foreground text-center">{APP_SHORT_NAME}</p>
        </div>
      )}
    </div>
  );
}
