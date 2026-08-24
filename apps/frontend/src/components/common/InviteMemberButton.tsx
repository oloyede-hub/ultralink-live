import React from 'react';
import { Sparkles, UserPlus } from 'lucide-react';

import { Button, ButtonProps } from '@/components/ui/button';
import { cn } from '@/lib/utils';

interface InviteMemberButtonProps extends ButtonProps {
  icon?: React.ElementType;
  showSparkles?: boolean;
  children?: React.ReactNode;
  open: boolean;
  onOpen: (open: boolean) => void;
}

export function InviteMemberButton({
  children = 'Invite Member',
  icon: Icon = UserPlus,
  showSparkles = true,
  onOpen,
  open,
  className,
  ...props
}: InviteMemberButtonProps) {
  return (
    <Button
      onClick={() => (open ? onOpen(false) : onOpen(true))}
      {...props}
      className={cn(
        'group gap-2',
        'border-primary/30',
        'hover:border-primary/60',
        'hover:shadow-sm',
        className,
      )}
    >
      {Icon && (
        <Icon
          className="size-4 shrink-0 transition-transform duration-200 group-hover:scale-105"
          aria-hidden="true"
        />
      )}

      <span>{children}</span>

      {showSparkles && (
        <Sparkles
          className="size-3.5 shrink-0 text-primary/70 transition-all duration-200 group-hover:text-primary"
          aria-hidden="true"
        />
      )}
    </Button>
  );
}
