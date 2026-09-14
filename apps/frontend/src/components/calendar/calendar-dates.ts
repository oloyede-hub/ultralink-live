import type { CalendarEvent, CalendarView } from './calendar.api';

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
export function calendarRange(key: string, view: CalendarView) {
  const selected = localDate(key);
  const start =
    view === 'day'
      ? selected
      : view === 'week'
        ? weekStart(selected)
        : weekStart(new Date(selected.getFullYear(), selected.getMonth(), 1));
  const days = view === 'day' ? 1 : view === 'week' ? 7 : 42;
  return {
    start,
    end: addDays(start, days),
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
export function eventsOnDay(events: CalendarEvent[], day: Date) {
  const start = localDate(dayKey(day)),
    end = addDays(start, 1);
  return events.filter((event) => new Date(event.startAt) < end && eventEnd(event) > start);
}
export const timeLabel = (value: string | Date) =>
  new Date(value).toLocaleTimeString(undefined, { hour: 'numeric', minute: '2-digit' });
export const dateLabel = (value: string | Date) =>
  new Date(value).toLocaleDateString(undefined, {
    weekday: 'short',
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });

// Give simultaneous events separate lanes, including minimum display height.
export function layoutDay(events: CalendarEvent[], day: Date) {
  const start = localDate(dayKey(day)),
    end = addDays(start, 1);
  const minute = (value: Date) => value.getHours() * 60 + value.getMinutes();
  const items = eventsOnDay(events, day)
    .map((event) => ({
      event,
      start: new Date(event.startAt) <= start ? 0 : minute(new Date(event.startAt)),
      end: eventEnd(event) >= end ? 1440 : minute(eventEnd(event)),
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
