// Match the existing scheduling and clinical case views (West Africa Time, no DST).
export function dashboardDay(now: Date) {
  const offset = 60 * 60_000;
  const day = new Date(now.getTime() + offset).toISOString().slice(0, 10);
  const start = new Date(`${day}T00:00:00+01:00`);
  return { start, end: new Date(start.getTime() + 86400_000) };
}
