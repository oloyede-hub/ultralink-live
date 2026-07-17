import Image from 'next/image';
import { cn } from '@/lib/utils';
import { APP_SHORT_NAME } from '@/constants/app';

interface AppLogoProps {
  collapsed?: boolean;
  className?: string;
}

export function AppLogo({ collapsed = false, className }: AppLogoProps) {
  return (
    <div className={cn('flex justify-center items-center gap-3', className)}>
      {collapsed && (
        <Image
          src="/core/screen.png"
          alt={APP_SHORT_NAME}
          width={40}
          height={40}
          className="w-full"
          priority
        />
      )}

      {!collapsed && (
        <div className="flex items-center leading-tight">
          <Image
            src="/core/screen.png"
            alt={APP_SHORT_NAME}
            width={40}
            height={40}
            className="w-full"
            priority
          />
          <div className="flex flex-col">
            <span className="text-lg font-bold tracking-tight">UltraLink</span>

            <span className="text-xs text-muted-foreground">Healthcare Intelligence</span>
          </div>
        </div>
      )}
    </div>
  );
}
