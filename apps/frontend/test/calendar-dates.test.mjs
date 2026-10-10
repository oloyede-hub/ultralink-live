import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import vm from 'node:vm';
import ts from 'typescript';
const { outputText } = ts.transpileModule(
  readFileSync(new URL('../src/components/calendar/calendar-dates.ts', import.meta.url), 'utf8'),
  {
    compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2020 },
  },
);
const loaded = { exports: {} };
vm.runInNewContext(outputText, { exports: loaded.exports, Date });
const { dayKey, localDate, calendarRange, navigateDate, eventsOnDay, layoutDay } = loaded.exports;
const event = (id, start, end) => ({
  id,
  startAt: new Date(start).toISOString(),
  endAt: new Date(end).toISOString(),
});

test('week begins on Monday, including Sunday selection and year boundary', () => {
  assert.equal(dayKey(calendarRange('2027-01-03', 'week').start), '2026-12-28');
  assert.equal(dayKey(calendarRange('2027-01-03', 'week').end), '2027-01-04');
});
test('month navigation clamps to first day instead of skipping short months', () => {
  assert.equal(navigateDate('2028-01-31', 'month', 1), '2028-02-01');
  assert.equal(navigateDate('2028-03-31', 'month', -1), '2028-02-01');
  assert.equal(calendarRange('2028-02-29', 'month').days.length, 42);
});
test('day and week navigation use local calendar dates across DST', () => {
  const previousTimezone = process.env.TZ;
  try {
    process.env.TZ = 'America/New_York';
    assert.equal(dayKey(localDate('2026-03-08')), '2026-03-08');
    const spring = calendarRange('2026-03-08', 'day');
    assert.equal((spring.end - spring.start) / 3600000, 23);
    assert.equal(navigateDate('2026-03-08', 'day', 1), '2026-03-09');
    const fall = calendarRange('2026-11-01', 'day');
    assert.equal((fall.end - fall.start) / 3600000, 25);
  } finally {
    if (previousTimezone === undefined) delete process.env.TZ;
    else process.env.TZ = previousTimezone;
  }
});
test('midnight boundaries are exclusive and overnight events span both days', () => {
  const records = [
    event('night', '2026-09-14T23:30:00', '2026-09-15T00:30:00'),
    event('boundary', '2026-09-14T23:00:00', '2026-09-15T00:00:00'),
  ];
  assert.equal(eventsOnDay(records, localDate('2026-09-14')).length, 2);
  const next = eventsOnDay(records, localDate('2026-09-15'));
  assert.equal(next.length, 1);
  assert.equal(next[0].id, 'night');
});
test('overlapping events receive separate lanes and subsequent events regain full width', () => {
  const records = [
    event('a', '2026-09-14T09:00:00', '2026-09-14T10:00:00'),
    event('b', '2026-09-14T09:30:00', '2026-09-14T10:30:00'),
    event('c', '2026-09-14T11:00:00', '2026-09-14T11:30:00'),
  ];
  const result = layoutDay(records, localDate('2026-09-14'));
  assert.equal(result[0].lanes, 2);
  assert.equal(result[1].lanes, 2);
  assert.notEqual(result[0].lane, result[1].lane);
  assert.equal(result[2].lanes, 1);
});

test('saved timezone changes real API boundaries and event day placement', () => {
  const range = calendarRange('2026-10-10', 'day', 'Africa/Lagos');
  assert.equal(range.start.toISOString(), '2026-10-09T23:00:00.000Z');
  assert.equal(range.end.toISOString(), '2026-10-10T23:00:00.000Z');
  const records = [event('night', '2026-10-09T23:30:00Z', '2026-10-10T00:30:00Z')];
  assert.equal(eventsOnDay(records, localDate('2026-10-10'), 'Africa/Lagos')[0].id, 'night');
  assert.equal(eventsOnDay(records, localDate('2026-10-09'), 'Africa/Lagos').length, 0);
  assert.equal(layoutDay(records, localDate('2026-10-10'), 'Africa/Lagos')[0].start, 30);
});
test('saved timezone boundaries respect both DST changes', () => {
  const spring = calendarRange('2026-03-08', 'day', 'America/New_York');
  const autumn = calendarRange('2026-11-01', 'day', 'America/New_York');
  assert.equal((spring.end - spring.start) / 3600000, 23);
  assert.equal((autumn.end - autumn.start) / 3600000, 25);
});
