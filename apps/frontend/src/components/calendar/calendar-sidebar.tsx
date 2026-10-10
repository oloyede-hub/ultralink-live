import { Lightbulb } from 'lucide-react';
import { Card } from '@/components/shared/Card/card';
import { DateCalendar } from '@/components/shared/DateCalendar/date-calendar';
import { Button } from '@/components/ui/button';
import { CalendarEventCard } from './calendar-event-card';
import { CalendarPreferences } from './calendar-preferences';
import type { CalendarEvent } from './calendar.api';
import { dateLabel, localDate, eventsOnDay } from './calendar-dates';

export function CalendarSidebar({
  timezone,
  date,
  events,
  onDate,
  onSelect,
  onList,
}: {
  timezone?: string;
  date: string;
  events: CalendarEvent[];
  onDate: (date: string) => void;
  onSelect: (event: CalendarEvent) => void;
  onList: () => void;
}) {
  const daily = eventsOnDay(events, localDate(date), timezone);
  return (
    <aside className="space-y-4" aria-label="Schedule overview">
      <Card variant="outline" className="p-3">
        <DateCalendar
          key={date.slice(0, 7)}
          value={date}
          onChange={onDate}
          min="1900-01-01"
          max="2199-12-31"
        />
      </Card>
      <Card variant="outline" className="space-y-3 p-4">
        <div className="flex items-center justify-between gap-2">
          <h2 className="text-sm font-semibold">{dateLabel(localDate(date))}</h2>
          <span className="text-xs text-primary">{daily.length} events</span>
        </div>
        {daily.length ? (
          daily
            .slice(0, 3)
            .map((event) => <CalendarEventCard key={event.id} event={event} onSelect={onSelect} />)
        ) : (
          <p className="py-4 text-sm text-muted-foreground">No events scheduled for this date.</p>
        )}
        <Button variant="outline" size="sm" className="w-full" onClick={onList}>
          View All Events
        </Button>
      </Card>
      <Card variant="outline" className="space-y-2 p-4">
        <h2 className="text-sm font-semibold">Upcoming Assignments</h2>
        <p className="text-sm text-muted-foreground">
          No dated assignments. Assignments will appear here when they have a scheduled time.
        </p>
      </Card>
      <Card variant="medical" className="space-y-3 p-4">
        <div className="flex gap-3">
          <Lightbulb className="size-6 shrink-0 text-primary" />
          <div>
            <h2 className="text-sm font-semibold">Stay organized</h2>
            <p className="mt-1 text-xs leading-relaxed text-muted-foreground">
              Keep your notification preferences up to date for collaboration requests and
              reminders.
            </p>
          </div>
        </div>
        <CalendarPreferences />
      </Card>
    </aside>
  );
}
