import * as React from 'react';
import Link from 'next/link';
import { ChevronRight } from 'lucide-react';

import { cn } from '@/lib/utils';
import { Card } from '@/components/shared/Card';
import { IconContainer } from '@/components/shared/IconContainer';

export interface ActionTileProps extends React.HTMLAttributes<HTMLAnchorElement> {
  readonly title: string;
  readonly description?: string;
  readonly href: string;
  readonly icon: React.ReactNode;
}

function ActionTile({
  title,
  description,
  href,
  icon,
  className,
  ...props
}: ActionTileProps): React.JSX.Element {
  return (
    <Link href={href} className={cn('block h-full', className)} {...props}>
      <Card variant="interactive" className="flex h-full items-center gap-4 p-5">
        <IconContainer size="lg" variant="medical">
          {icon}
        </IconContainer>

        <div className="min-w-0 flex-1">
          <h3 className="font-medium">{title}</h3>

          {description && (
            <p className="mt-1 text-sm text-muted-foreground line-clamp-2">{description}</p>
          )}
        </div>

        <ChevronRight className="size-5 text-muted-foreground" />
      </Card>
    </Link>
  );
}

ActionTile.displayName = 'ActionTile';

export { ActionTile };
