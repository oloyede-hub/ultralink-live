import type { ComponentType } from 'react';
import { Button } from '@/components/ui/button';
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip';

export function RoomControl({
  label,
  displayLabel,
  icon: Icon,
  active,
  disabled,
  reason,
  onClick,
  compact = false,
  destructive = false,
}: {
  label: string;
  displayLabel?: string;
  compact?: boolean;
  destructive?: boolean;
  icon: ComponentType<{ className?: string }>;
  active?: boolean;
  disabled?: boolean;
  reason?: string;
  onClick: () => void;
}) {
  return (
    <Tooltip>
      <TooltipTrigger asChild>
        <span className="room-control inline-flex shrink-0" tabIndex={disabled ? 0 : undefined}>
          <Button
            variant="ghost"
            disabled={disabled}
            aria-label={label}
            aria-pressed={active}
            onClick={onClick}
            className={
              'room-action h-auto min-w-0 flex-col rounded-xl ' +
              (compact && active
                ? 'bg-primary/15 text-primary ring-1 ring-inset ring-primary/70'
                : '')
            }
          >
            <span
              className={
                (compact
                  ? 'room-action-icon grid place-items-center '
                  : 'room-action-icon grid place-items-center rounded-full border shadow-sm ') +
                (destructive
                  ? 'border-destructive bg-destructive text-destructive-foreground'
                  : active
                    ? 'border-primary bg-primary/10 text-primary'
                    : compact
                      ? ''
                      : 'border-border bg-secondary/40')
              }
            >
              <Icon className={compact ? 'size-5' : 'size-6'} />
            </span>
            <span className="room-action-label">{displayLabel || label}</span>
          </Button>
        </span>
      </TooltipTrigger>
      <TooltipContent>
        {disabled ? reason || 'Join with an ultrasound source to use this tool.' : label}
      </TooltipContent>
    </Tooltip>
  );
}
