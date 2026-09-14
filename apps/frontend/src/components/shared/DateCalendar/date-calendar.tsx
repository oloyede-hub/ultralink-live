'use client';
import { useState } from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';
export function DateCalendar({
  value,
  onChange,
  min,
  max,
}: {
  value: string;
  onChange: (date: string) => void;
  min: string;
  max: string;
}) {
  const [month, setMonth] = useState(() => (value || min).slice(0, 7) + '-01');
  const first = new Date(month + 'T12:00:00Z'),
    offset = (first.getUTCDay() + 6) % 7;
  const days = new Date(Date.UTC(first.getUTCFullYear(), first.getUTCMonth() + 1, 0)).getUTCDate();
  const adjacent = (delta: number) =>
    new Date(Date.UTC(first.getUTCFullYear(), first.getUTCMonth() + delta, 1, 12))
      .toISOString()
      .slice(0, 10);
  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <p className="font-semibold" aria-live="polite">
          {new Intl.DateTimeFormat('en-GB', {
            month: 'long',
            year: 'numeric',
            timeZone: 'UTC',
          }).format(first)}
        </p>
        <div className="flex gap-1">
          <Button
            type="button"
            variant="ghost"
            size="icon"
            aria-label="Previous month"
            disabled={adjacent(-1).slice(0, 7) < min.slice(0, 7)}
            onClick={() => setMonth(adjacent(-1))}
          >
            <ChevronLeft />
          </Button>
          <Button
            type="button"
            variant="ghost"
            size="icon"
            aria-label="Next month"
            disabled={adjacent(1).slice(0, 7) > max.slice(0, 7)}
            onClick={() => setMonth(adjacent(1))}
          >
            <ChevronRight />
          </Button>
        </div>
      </div>
      <div className="grid grid-cols-7 gap-1 text-center">
        {['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'].map((day) => (
          <span key={day} className="pb-2 text-xs text-muted-foreground">
            {day}
          </span>
        ))}
        {Array.from({ length: Math.ceil((offset + days) / 7) * 7 }, (_, index) => {
          const date = new Date(
              Date.UTC(first.getUTCFullYear(), first.getUTCMonth(), index - offset + 1, 12),
            ),
            key = date.toISOString().slice(0, 10),
            outside = date.getUTCMonth() !== first.getUTCMonth();
          return (
            <Button
              key={key}
              type="button"
              variant={key === value ? 'primary' : 'ghost'}
              size="sm"
              className={cn('h-10 w-full px-0 font-normal', outside && 'text-muted-foreground/40')}
              disabled={outside || key < min || key > max}
              aria-pressed={key === value}
              aria-label={new Intl.DateTimeFormat('en-GB', {
                dateStyle: 'full',
                timeZone: 'UTC',
              }).format(date)}
              onClick={() => onChange(key)}
            >
              {date.getUTCDate()}
            </Button>
          );
        })}
      </div>
    </div>
  );
}
