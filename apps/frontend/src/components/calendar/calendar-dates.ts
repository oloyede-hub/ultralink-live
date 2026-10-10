import type { CalendarEvent, CalendarView } from './calendar.api';

// Calendar grid dates represent wall-clock dates; API boundaries remain real instants.
export function wallDate(value: string | Date, timezone?: string) {
  const date = new Date(value);
  if (!timezone) return date;
  const parts = new Intl.DateTimeFormat('en-CA', {
    timeZone: timezone,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    hourCycle: 'h23',
  }).formatToParts(date);
  const get = (type: string) => Number(parts.find((part) => part.type === type)?.value);
  return new Date(
    get('year'),
    get('month') - 1,
    get('day'),
    get('hour'),
    get('minute'),
    get('second'),
  );
}
export function zonedMidnight(day: Date, timezone?: string) {
  if (!timezone) return localDate(dayKey(day));
  const target = Date.UTC(day.getFullYear(), day.getMonth(), day.getDate());
  let instant = target;
  for (let i = 0; i < 4; i++) {
    const wall = wallDate(new Date(instant), timezone);
    const observed = Date.UTC(
      wall.getFullYear(),
      wall.getMonth(),
      wall.getDate(),
      wall.getHours(),
      wall.getMinutes(),
      wall.getSeconds(),
    );
    instant += target - observed;
  }
  return new Date(instant);
}

export function dayKey(date = new Date()) {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;
}
export function localDate(key: string) {
  const [year, month, day] = key.split('-').map(Number);
  return new Date(year, month - 1, day);
}
export function addDays(date: Date, days: number) {
  const result = new Date(date);
  result.setDate(result.getDate() + days);
  return result;
}
export function weekStart(date: Date) {
  const start = localDate(dayKey(date));
  return addDays(start, -((start.getDay() + 6) % 7));
}
export function calendarRange(key: string, view: CalendarView, timezone?: string) {
  const selected = localDate(key);
  const start =
    view === 'day'
      ? selected
      : view === 'week'
        ? weekStart(selected)
        : weekStart(new Date(selected.getFullYear(), selected.getMonth(), 1));
  const days = view === 'day' ? 1 : view === 'week' ? 7 : 42;
  return {
    start: zonedMidnight(start, timezone),
    end: zonedMidnight(addDays(start, days), timezone),
    days: Array.from({ length: days }, (_, i) => addDays(start, i)),
  };
}
export function navigateDate(key: string, view: CalendarView, direction: number) {
  const date = localDate(key);
  if (view === 'month' || view === 'list')
    return dayKey(new Date(date.getFullYear(), date.getMonth() + direction, 1));
  return dayKey(addDays(date, direction * (view === 'week' ? 7 : 1)));
}
export function eventEnd(event: CalendarEvent, now = new Date()) {
  return event.endAt
    ? new Date(event.endAt)
    : new Date(Math.max(now.getTime(), new Date(event.startAt).getTime() + 30 * 60_000));
}
export function eventsOnDay(events: CalendarEvent[], day: Date, timezone?: string) {
  const start = localDate(dayKey(day)),
    end = addDays(start, 1);
  return events.filter(
    (event) =>
      wallDate(event.startAt, timezone) < end && wallDate(eventEnd(event), timezone) > start,
  );
}
export const timeLabel = (value: string | Date, timezone?: string) =>
  new Date(value).toLocaleTimeString(undefined, {
    hour: 'numeric',
    minute: '2-digit',
    timeZone: timezone,
  });
export const dateLabel = (value: string | Date, timezone?: string) =>
  new Date(value).toLocaleDateString(undefined, {
    weekday: 'short',
    month: 'short',
    day: 'numeric',
    year: 'numeric',
    timeZone: timezone,
  });

// Give simultaneous events separate lanes, including minimum display height.
export function layoutDay(events: CalendarEvent[], day: Date, timezone?: string) {
  const start = localDate(dayKey(day)),
    end = addDays(start, 1);
  const minute = (value: Date) => {
    const wall = wallDate(value, timezone);
    return wall.getHours() * 60 + wall.getMinutes();
  };
  const items = eventsOnDay(events, day, timezone)
    .map((event) => ({
      event,
      start: wallDate(event.startAt, timezone) <= start ? 0 : minute(new Date(event.startAt)),
      end: wallDate(eventEnd(event), timezone) >= end ? 1440 : minute(eventEnd(event)),
      lane: 0,
      lanes: 1,
    }))
    .sort((a, b) => a.start - b.start);
  let group: typeof items = [],
    laneEnds: number[] = [];
  const finish = () => {
    group.forEach((item) => {
      item.lanes = laneEnds.length;
    });
    group = [];
    laneEnds = [];
  };
  for (const item of items) {
    if (group.length && laneEnds.every((endMinute) => endMinute <= item.start)) finish();
    let lane = laneEnds.findIndex((endMinute) => endMinute <= item.start);
    if (lane < 0) lane = laneEnds.length;
    item.lane = lane;
    laneEnds[lane] = Math.max(item.end, item.start + 30);
    group.push(item);
  }
  finish();
  return items;
}
