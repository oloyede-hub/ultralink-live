// @/components/shared/Widget.tsx
import * as React from 'react';
import Link from 'next/link';
import { ChevronRight } from 'lucide-react';

import { cn } from '@/lib/utils';
import {
  Card,
  CardAction,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/shared/Card';

export interface WidgetProps extends React.HTMLAttributes<HTMLDivElement> {
  readonly title: string;
  readonly description?: string;
  readonly icon?: React.ReactNode;
  readonly action?: React.ReactNode;
  readonly href?: string;
  readonly children: React.ReactNode;
}

function Widget({
  title,
  description,
  icon,
  action,
  href,
  children,
  className,
  ...props
}: WidgetProps): React.JSX.Element {
  return (
    <Card
      variant="default"
      size="lg"
      className={cn(
        'h-full flex flex-col border-border/50 bg-card/60 backdrop-blur-md shadow-[0_8px_30px_rgb(0,0,0,0.02)] transition-all duration-300 hover:shadow-[0_8px_30px_rgb(0,0,0,0.04)]',
        className,
      )}
      {...props}
    >
      <CardHeader className="flex items-center justify-between border-b border-border/30 pb-4 px-6 pt-6">
        <div className="flex items-start gap-3">
          {icon && <div className="mt-0.5 text-primary">{icon}</div>}

          <div className="space-y-0.5">
            <CardTitle className="text-sm font-bold tracking-tight text-foreground">
              {title}
            </CardTitle>

            {description && (
              <CardDescription className="text-xs text-muted-foreground/80">
                {description}
              </CardDescription>
            )}
          </div>
        </div>

        <CardAction>
          {action ??
            (href && (
              <Link
                href={href}
                className="flex items-center gap-1 text-xs font-semibold text-primary transition-all hover:gap-1.5 hover:opacity-80"
              >
                View all
                <ChevronRight className="size-3.5 transition-transform" />
              </Link>
            ))}
        </CardAction>
      </CardHeader>

      {/* 
        - Applied flex-1 & overflow-y-auto so overflow is contained inside the card 
        - Applied no-scrollbar to hide the native system scrollbars while keeping manual trackpad/mouse scroll active
      */}
      <CardContent className="p-6 flex-1 overflow-y-auto no-scrollbar">{children}</CardContent>
    </Card>
  );
}

Widget.displayName = 'Widget';

export { Widget };
