import { BadRequestException } from '@nestjs/common';
import { Type } from 'class-transformer';
import { IsIn, IsInt, IsOptional, IsString, Max, Min } from 'class-validator';

export class AnalyticsQuery {
  @IsOptional()
  @IsIn(['7', '30', '90', 'custom'])
  range: '7' | '30' | '90' | 'custom' = '30';

  @IsOptional()
  @IsString()
  from?: string;

  @IsOptional()
  @IsString()
  to?: string;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(10000)
  page = 1;
}

const day = 86_400_000;
/** Inclusive calendar dates, exclusive SQL upper bound. All buckets are UTC. */
export function analyticsRange(query: AnalyticsQuery, now = new Date()) {
  const parse = (value?: string) => {
    if (!value || !/^\d{4}-\d{2}-\d{2}$/.test(value))
      throw new BadRequestException('Use valid YYYY-MM-DD dates.');
    const date = new Date(`${value}T00:00:00.000Z`);
    if (
      !Number.isFinite(date.getTime()) ||
      date.toISOString().slice(0, 10) !== value
    )
      throw new BadRequestException('Use valid calendar dates.');
    return date;
  };
  const range = query.range || '30';
  if (!['7', '30', '90', 'custom'].includes(range))
    throw new BadRequestException('Choose a supported date range.');
  const end =
    range === 'custom'
      ? new Date(parse(query.to).getTime() + day)
      : new Date(
          Date.UTC(
            now.getUTCFullYear(),
            now.getUTCMonth(),
            now.getUTCDate() + 1,
          ),
        );
  const start =
    range === 'custom'
      ? parse(query.from)
      : new Date(end.getTime() - Number(range) * day);
  const days = (end.getTime() - start.getTime()) / day;
  if (days < 1 || days > 366)
    throw new BadRequestException(
      'Choose between 1 and 366 days, with the start before the end.',
    );
  if (
    !Number.isInteger(query.page ?? 1) ||
    (query.page ?? 1) < 1 ||
    (query.page ?? 1) > 10000
  )
    throw new BadRequestException('Invalid analytics page.');
  return {
    start,
    end,
    previousStart: new Date(start.getTime() - days * day),
    days,
    step: days > 31 ? 7 : 1,
  };
}

export function percentageChange(
  current: number,
  previous: number,
): number | null {
  return previous > 0
    ? Math.round(((current - previous) / previous) * 1000) / 10
    : null;
}

export interface AnalyticsPoint {
  date: string;
  consultations: number;
  completed: number;
  experts: number;
  duration: number;
  averageDuration: number;
  casesCreated: number;
  casesAssigned: number;
  casesCompleted: number;
}
export interface AnalyticsMetric {
  key: string;
  label: string;
  value: number;
  previous: number;
  change: number | null;
  unit: 'count' | 'minutes';
  definition: string;
  seriesKey: keyof AnalyticsPoint;
}
export interface AnalyticsPerson {
  id: string;
  name: string;
  consultations: number;
  completed: number;
  minutes: number;
  cases: number;
  lastActivity: string | null;
}
export interface AnalyticsDto {
  scope: 'workspace' | 'personal';
  role: string;
  from: string;
  to: string;
  timezone: 'UTC';
  granularity: 'daily' | 'weekly';
  metrics: AnalyticsMetric[];
  series: AnalyticsPoint[];
  statuses: { status: string; count: number }[];
  cases: {
    created: number;
    assigned: number;
    completed: number;
    active: number;
    awaiting: number;
  };
  experts: { items: AnalyticsPerson[]; total: number };
  operators: { items: AnalyticsPerson[]; total: number };
  page: number;
  pageSize: number;
  recent: {
    id: string;
    kind: string;
    at: string;
    caseId: string;
    reference: string | null;
    href: string | null;
  }[];
  upcoming: { count: number; nextAt: string | null };
  durationCoverage: { measured: number; excluded: number };
}
