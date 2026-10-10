import { ChevronLeft, ChevronRight, ListFilter } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { eventTypes, eventStatuses, type CalendarScope, type CalendarView } from './calendar.api';
import { dayKey, localDate, navigateDate, wallDate } from './calendar-dates';
import { useAuthStore } from '@/features/auth/store/auth.store';

const scopes: [CalendarScope, string][] = [
  ['mine', 'My Schedule'],
  ['all', 'All Events'],
  ['assigned', 'Assigned to Me'],
  ['created', 'Created by Me'],
];
export function CalendarTabs({
  scope,
  onChange,
}: {
  scope: CalendarScope;
  onChange: (scope: CalendarScope) => void;
}) {
  return (
    <div className="flex gap-1 overflow-x-auto" role="group" aria-label="Calendar scope">
      {scopes.map(([value, label]) => (
        <Button
          key={value}
          variant="ghost"
          aria-pressed={scope === value}
          onClick={() => onChange(value)}
          className={`shrink-0 rounded-b-none border-b-2 shadow-none transition-colors hover:scale-100 active:scale-100 ${scope === value ? 'border-primary bg-primary/10 text-primary' : 'border-transparent bg-muted/50 text-muted-foreground'}`}
        >
          {label}
        </Button>
      ))}
    </div>
  );
}
export function CalendarToolbar({
  date,
  view,
  type,
  status,
  onDate,
  onView,
  onType,
  onStatus,
}: {
  date: string;
  view: CalendarView;
  type: string;
  status: string;
  onDate: (date: string) => void;
  onView: (view: CalendarView) => void;
  onType: (type: string) => void;
  onStatus: (status: string) => void;
}) {
  const timezone = useAuthStore((s) => s.profile?.timezone) || undefined;
  return (
    <div className="flex flex-wrap items-center justify-between gap-3 border-b p-3">
      <div className="flex items-center gap-1">
        <Button
          size="sm"
          variant="outline"
          onClick={() => onDate(dayKey(wallDate(new Date(), timezone)))}
        >
          Today
        </Button>
        <Button
          size="icon"
          className="size-9"
          variant="outline"
          aria-label={`Previous ${view === 'list' ? 'month' : view}`}
          onClick={() => onDate(navigateDate(date, view, -1))}
        >
          <ChevronLeft />
        </Button>
        <Button
          size="icon"
          className="size-9"
          variant="outline"
          aria-label={`Next ${view === 'list' ? 'month' : view}`}
          onClick={() => onDate(navigateDate(date, view, 1))}
        >
          <ChevronRight />
        </Button>
        <h2 className="ml-2 text-sm font-semibold" aria-live="polite">
          {localDate(date).toLocaleDateString(undefined, { month: 'long', year: 'numeric' })}
        </h2>
      </div>
      <div className="flex items-center gap-2">
        <div className="flex rounded-lg bg-muted p-1" role="group" aria-label="Calendar view">
          {(['day', 'week', 'month', 'list'] as const).map((value) => (
            <Button
              key={value}
              size="xs"
              variant={view === value ? 'primary' : 'ghost'}
              aria-pressed={view === value}
              onClick={() => onView(value)}
              className="capitalize hover:scale-100 active:scale-100"
            >
              {value}
            </Button>
          ))}
        </div>
        <Popover>
          <PopoverTrigger asChild>
            <Button size="sm" variant="outline" leftIcon={<ListFilter />}>
              Filters{type || status ? ' •' : ''}
            </Button>
          </PopoverTrigger>
          <PopoverContent align="end" className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="calendar-type">Event type</Label>
              <Select
                value={type || 'all'}
                onValueChange={(value) => onType(value === 'all' ? '' : value)}
              >
                <SelectTrigger id="calendar-type">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All event types</SelectItem>
                  {Object.entries(eventTypes).map(([value, label]) => (
                    <SelectItem key={value} value={value}>
                      {label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <Label htmlFor="calendar-status">Status</Label>
              <Select
                value={status || 'current'}
                onValueChange={(value) => onStatus(value === 'current' ? '' : value)}
              >
                <SelectTrigger id="calendar-status">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="current">Current events</SelectItem>
                  <SelectItem value="all">Include cancelled and declined</SelectItem>
                  {Object.entries(eventStatuses)
                    .filter(([value]) => value !== 'waiting')
                    .map(([value, label]) => (
                      <SelectItem key={value} value={value}>
                        {label}
                      </SelectItem>
                    ))}
                </SelectContent>
              </Select>
            </div>
            <Button
              variant="link"
              onClick={() => {
                onType('');
                onStatus('');
              }}
            >
              Clear filters
            </Button>
          </PopoverContent>
        </Popover>
      </div>
    </div>
  );
}
