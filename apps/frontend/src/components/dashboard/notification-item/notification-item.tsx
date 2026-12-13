import * as React from 'react';
import { BellDot } from 'lucide-react';

import { cn } from '@/lib/utils';
import { IconContainer } from '@/components/shared/IconContainer';
import { StatusBadge } from '@/components/shared/StatusBadge';

type NotificationVariant = 'info' | 'success' | 'warning' | 'danger';

export interface NotificationItemProps extends React.HTMLAttributes<HTMLDivElement> {
  readonly title: string;
  readonly description: string;
  readonly time: string;
  readonly variant?: NotificationVariant;
  readonly unread?: boolean;
}

const variantMap = {
  info: 'primary',
  success: 'success',
  warning: 'warning',
  danger: 'danger',
} as const;

function NotificationItem({
  title,
  description,
  time,
  variant = 'info',
  unread = false,
  className,
  ...props
}: NotificationItemProps): React.JSX.Element {
  return (
    <div
      className={cn('flex gap-3 rounded-lg p-3 transition-colors hover:bg-muted/40', className)}
      {...props}
    >
      <IconContainer variant={variantMap[variant]}>
        <BellDot className="size-4" />
      </IconContainer>

      <div className="min-w-0 flex-1">
        <div className="flex items-center justify-between gap-3">
          <h4 className="font-medium">{title}</h4>

          {unread && <StatusBadge variant="primary">New</StatusBadge>}
        </div>

        <p className="mt-1 text-sm text-muted-foreground">{description}</p>

        <span className="mt-2 block text-xs text-muted-foreground">{time}</span>
      </div>
    </div>
  );
}

NotificationItem.displayName = 'NotificationItem';

export { NotificationItem };
