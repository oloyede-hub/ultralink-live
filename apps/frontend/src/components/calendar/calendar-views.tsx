import { useEffect, useRef } from 'react';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';
import { CalendarEventCard } from './calendar-event-card';
import type { CalendarEvent, CalendarView } from './calendar.api';
import {
  calendarRange,
  dateLabel,
  dayKey,
  eventsOnDay,
  layoutDay,
  localDate,
  timeLabel,
  wallDate,
} from './calendar-dates';

export function CalendarViews({
  timezone,
  events,
  date,
  view,
  now,
  onSelect,
  onDate,
}: {
  timezone?: string;
  events: CalendarEvent[];
  date: string;
  view: CalendarView;
  now: Date;
  onSelect: (event: CalendarEvent) => void;
  onDate: (date: string) => void;
}) {
  const { days } = calendarRange(date, view);
  const scroll = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (scroll.current) scroll.current.scrollTop = 8 * 120;
  }, [view]);
  if (view === 'list')
    return (
      <div className="max-h-160 space-y-5 overflow-y-auto p-4">
        {days.map((day) => {
          const daily = eventsOnDay(events, day, timezone);
          return daily.length ? (
            <section key={dayKey(day)} className="space-y-2">
              <h3 className="text-sm font-semibold">{dateLabel(day)}</h3>
              <div className="grid gap-2 sm:grid-cols-2">
                {daily.map((event) => (
                  <CalendarEventCard key={event.id} event={event} onSelect={onSelect} />
                ))}
              </div>
            </section>
          ) : null;
        })}
      </div>
    );
  if (view === 'month')
    return (
      <div className="overflow-x-auto">
        <div className="min-w-160">
          <div className="grid grid-cols-7 border-b">
            {['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'].map((day) => (
              <span className="p-3 text-center text-xs font-medium" key={day}>
                {day}
              </span>
            ))}
          </div>
          <div className="grid grid-cols-7">
            {days.map((day) => {
              const key = dayKey(day),
                daily = eventsOnDay(events, day, timezone);
              return (
                <div
                  key={key}
                  className={cn(
                    'min-h-32 space-y-1 border-b border-r p-1',
                    key === dayKey(wallDate(now, timezone)) && 'bg-primary/5',
                    day.getMonth() !== localDate(date).getMonth() && 'bg-muted/40',
                  )}
                >
                  <Button
                    variant={key === date ? 'primary' : 'ghost'}
                    size="xs"
                    aria-label={dateLabel(day)}
                    onClick={() => onDate(key)}
                  >
                    {day.getDate()}
                  </Button>
                  {daily.slice(0, 2).map((event) => (
                    <div key={event.id} className="h-16">
                      <CalendarEventCard event={event} onSelect={onSelect} compact />
                    </div>
                  ))}
                  {daily.length > 2 && (
                    <Button variant="link" size="xs" onClick={() => onDate(key)}>
                      +{daily.length - 2} more
                    </Button>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      </div>
    );
  return (
    <div className="overflow-x-auto">
      <div className={view === 'week' ? 'min-w-190' : ''}>
        <div
          className="grid border-b"
          style={{ gridTemplateColumns: `56px repeat(${days.length}, minmax(0, 1fr))` }}
        >
          <span className="p-2 text-[10px] text-muted-foreground">Local</span>
          {days.map((day) => (
            <button
              key={dayKey(day)}
              type="button"
              onClick={() => onDate(dayKey(day))}
              className={cn(
                'border-l py-2 text-xs focus-visible:ring-2 focus-visible:ring-ring',
                dayKey(day) === date && 'bg-primary/5 text-primary',
              )}
            >
              <span className="block">
                {day.toLocaleDateString(undefined, { weekday: 'short' })}
              </span>
              <span
                className={cn(
                  'mx-auto mt-1 flex size-6 items-center justify-center rounded-full',
                  dayKey(day) === dayKey(wallDate(now, timezone)) &&
                    'bg-primary text-primary-foreground',
                )}
              >
                {day.getDate()}
              </span>
            </button>
          ))}
        </div>
        <div ref={scroll} className="max-h-150 overflow-y-auto">
          <div
            className="relative grid"
            style={{
              height: 24 * 120,
              gridTemplateColumns: `56px repeat(${days.length}, minmax(0, 1fr))`,
            }}
          >
            <div>
              {Array.from({ length: 24 }, (_, hour) => (
                <div
                  key={hour}
                  className="border-b pr-1 pt-1 text-right text-[10px] text-muted-foreground"
                  style={{ height: 120 }}
                >
                  {timeLabel(new Date(2000, 0, 1, hour))}
                </div>
              ))}
            </div>
            {days.map((day) => (
              <div
                key={dayKey(day)}
                className={cn('relative border-l', dayKey(day) === date && 'bg-primary/5')}
              >
                {Array.from({ length: 24 }, (_, hour) => (
                  <div key={hour} className="border-b" style={{ height: 120 }}>
                    <div className="h-1/2 border-b border-border/40" />
                  </div>
                ))}
                {layoutDay(events, day, timezone).map(({ event, start, end, lane, lanes }) => (
                  <div
                    key={event.id}
                    className="absolute px-0.5"
                    style={{
                      top: start * 2,
                      height: Math.max(60, (end - start) * 2),
                      left: `${(lane / lanes) * 100}%`,
                      width: `${100 / lanes}%`,
                    }}
                  >
                    <CalendarEventCard event={event} onSelect={onSelect} compact />
                  </div>
                ))}
                {dayKey(day) === dayKey(wallDate(now, timezone)) && (
                  <div
                    aria-label="Current time"
                    className="pointer-events-none absolute z-10 w-full border-t border-destructive"
                    style={{
                      top:
                        (wallDate(now, timezone).getHours() * 60 +
                          wallDate(now, timezone).getMinutes()) *
                        2,
                    }}
                  >
                    <span className="absolute -left-1 -top-1 size-2 rounded-full bg-destructive" />
                  </div>
                )}
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
