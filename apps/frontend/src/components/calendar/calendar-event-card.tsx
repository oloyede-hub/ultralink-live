import { Video, CalendarDays } from 'lucide-react';
import { cn } from '@/lib/utils';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { type CalendarEvent, eventTypes, eventStatuses } from './calendar.api';
import { timeLabel } from './calendar-dates';
import { useAuthStore } from '@/features/auth/store/auth.store';

export function CalendarEventCard({
  event,
  onSelect,
  compact = false,
}: {
  event: CalendarEvent;
  onSelect: (event: CalendarEvent) => void;
  compact?: boolean;
}) {
  const timezone = useAuthStore((s) => s.profile?.timezone) || undefined;
  const live = event.type === 'LIVE_COLLABORATION' || event.status === 'active';
  const Icon = live ? Video : CalendarDays;
  const participant = event.participants.find((p) => event.assignedUserIds.includes(p.id));
  return (
    <button
      type="button"
      onClick={() => onSelect(event)}
      aria-label={`${event.title}, ${eventTypes[event.type]}, ${timeLabel(event.startAt, timezone)}, ${eventStatuses[event.status] || event.status}`}
      className={cn(
        'h-full w-full overflow-hidden rounded-md border border-l-[3px] p-2 text-left transition-colors hover:brightness-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring',
        live
          ? 'border-success/30 border-l-success bg-success/10'
          : event.status === 'pending'
            ? 'border-warning/30 border-l-warning bg-warning/10'
            : 'border-primary/20 border-l-primary bg-primary/10',
        compact && 'p-1 text-[10px] leading-tight',
      )}
    >
      <span className={cn('block text-muted-foreground', !compact && 'text-xs')}>
        {timeLabel(event.startAt, timezone)}
        {event.endAt ? ` – ${timeLabel(event.endAt, timezone)}` : ' · Ongoing'}
      </span>
      <span className={cn('block truncate font-semibold', !compact && 'mt-1 text-sm')}>
        {event.title}
      </span>
      <span className={cn('flex items-center gap-1 truncate', !compact && 'mt-1 text-xs')}>
        <Icon className="size-3 shrink-0" />
        <span className="truncate">{compact ? event.caseReference : eventTypes[event.type]}</span>
      </span>
      {!compact && (
        <span className="mt-1 block text-xs text-muted-foreground">
          {event.caseReference} · {eventStatuses[event.status] || event.status}
        </span>
      )}
      {participant && (
        <span
          className={cn(
            'mt-1 flex items-center gap-1 truncate',
            compact ? 'text-[9px]' : 'text-xs',
          )}
        >
          {!compact && (
            <Avatar className="size-5">
              <AvatarImage src={participant.avatarUrl || undefined} />
              <AvatarFallback>{participant.name.slice(0, 1)}</AvatarFallback>
            </Avatar>
          )}
          <span className="truncate">{participant.name}</span>
        </span>
      )}
    </button>
  );
}
