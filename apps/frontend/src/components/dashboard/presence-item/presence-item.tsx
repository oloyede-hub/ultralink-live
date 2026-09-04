import * as React from 'react';

import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';

import { cn } from '@/lib/utils';
import { StatusDot } from '@/components/shared/StatusDot';
import { StatusBadge } from '@/components/shared/StatusBadge';
import { WORKSPACE_ROLE } from '@/constants/app';

type PresenceStatus = 'online' | 'busy' | 'offline' | 'away' | 'consulting';

export interface PresenceItemProps extends React.HTMLAttributes<HTMLDivElement> {
  readonly name: string;
  readonly role: string;
  readonly organization?: string;
  readonly avatar?: string;
  readonly status: PresenceStatus;
}

const statusVariantMap = {
  online: 'success',
  busy: 'warning',
  offline: 'danger',
  away: 'neutral',
  consulting: 'primary',
} as const;

const statusLabelMap = {
  online: 'Online',
  busy: 'Busy',
  offline: 'Offline',
  away: 'Away',
  consulting: 'In Consultation',
} as const;

function PresenceItem({
  name,
  role = WORKSPACE_ROLE.OPERATOR,
  organization,
  avatar,
  status,
  className,
  ...props
}: PresenceItemProps): React.JSX.Element {
  const variant = statusVariantMap[status];

  return (
    <div
      className={cn(
        'flex items-center gap-3 rounded-lg border border-transparent p-2 transition-colors hover:border-border hover:bg-muted/40',
        className,
      )}
      {...props}
    >
      <div className="relative">
        <Avatar className="size-11">
          <AvatarImage src={avatar} />
          <AvatarFallback>
            {name
              .split(' ')
              .map((n) => n[0])
              .join('')
              .slice(0, 2)}
          </AvatarFallback>
        </Avatar>

        <StatusDot
          variant={variant}
          size="md"
          pulse={status === 'online' || status === 'consulting'}
          className="absolute bottom-0 right-0 ring-2 ring-background"
        />
      </div>

      <div className="min-w-0 flex-1">
        <h4 className="truncate font-medium">{name}</h4>

        <p className="text-sm text-muted-foreground">{role}</p>

        {organization && <p className="truncate text-xs text-muted-foreground">{organization}</p>}
      </div>

      <StatusBadge variant={variant} dot={false}>
        {statusLabelMap[status]}
      </StatusBadge>
    </div>
  );
}

PresenceItem.displayName = 'PresenceItem';

export { PresenceItem };
