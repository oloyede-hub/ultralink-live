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
    <Card variant="default" className={cn('h-full', className)} {...props}>
      <CardHeader>
        <div className="flex items-start gap-3">
          {icon}

          <div>
            <CardTitle>{title}</CardTitle>

            {description && <CardDescription>{description}</CardDescription>}
          </div>
        </div>

        <CardAction>
          {action ??
            (href && (
              <Link
                href={href}
                className="flex items-center gap-1 text-sm font-medium text-primary transition-colors hover:opacity-80"
              >
                View all
                <ChevronRight className="size-4" />
              </Link>
            ))}
        </CardAction>
      </CardHeader>

      <CardContent>{children}</CardContent>
    </Card>
  );
}

Widget.displayName = 'Widget';

export { Widget };
