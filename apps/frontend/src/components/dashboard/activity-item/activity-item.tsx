import * as React from 'react';

import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { cn } from '@/lib/utils';

export interface ActivityItemProps extends React.HTMLAttributes<HTMLDivElement> {
  readonly name: string;
  readonly description: string;
  readonly time: string;
  readonly avatar?: string;
}

function ActivityItem({
  name,
  description,
  time,
  avatar,
  className,
  ...props
}: ActivityItemProps): React.JSX.Element {
  return (
    <div
      className={cn(
        'flex items-start gap-3 rounded-lg p-2 transition-colors hover:bg-muted/50',
        className,
      )}
      {...props}
    >
      <Avatar className="size-10">
        <AvatarImage src={avatar} />
        <AvatarFallback>
          {name
            .split(' ')
            .map((n) => n[0])
            .join('')
            .slice(0, 2)}
        </AvatarFallback>
      </Avatar>

      <div className="min-w-0 flex-1">
        <p className="text-sm leading-5">
          <span className="font-semibold">{name}</span>{' '}
          <span className="text-muted-foreground">{description}</span>
        </p>

        <span className="text-xs text-muted-foreground">{time}</span>
      </div>
    </div>
  );
}

ActivityItem.displayName = 'ActivityItem';

export { ActivityItem };
