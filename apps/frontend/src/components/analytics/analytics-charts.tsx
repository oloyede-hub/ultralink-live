'use client';

import { useId } from 'react';
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Legend,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import type { AnalyticsDto, AnalyticsMetric, AnalyticsPoint } from './analytics.types';

const colors = ['var(--chart-1)', 'var(--chart-2)', 'var(--chart-3)'];
const dateLabel = (value: string) =>
  new Date(`${value}T00:00:00Z`).toLocaleDateString(undefined, {
    month: 'short',
    day: 'numeric',
    timeZone: 'UTC',
  });
const labels: Record<string, string> = { WAITING: 'Waiting', ACTIVE: 'Active', ENDED: 'Ended' };
const axes = { stroke: 'var(--muted-foreground)', fontSize: 11, tickLine: false, axisLine: false };

function ChartTooltip({
  active,
  payload,
  label,
}: {
  active?: boolean;
  payload?: readonly { name?: string | number; value?: string | number; color?: string }[];
  label?: string | number;
}) {
  if (!active || !payload?.length) return null;
  return (
    <div className="rounded-xl border border-border bg-popover px-3 py-2 text-xs text-popover-foreground shadow-lg">
      {label != null && (
        <p className="mb-2 font-medium">
          {typeof label === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(label)
            ? dateLabel(label)
            : label}
        </p>
      )}
      {payload.map((item, index) => (
        <p key={index} className="flex items-center gap-2 leading-6">
          <span aria-hidden className="size-2 rounded-full" style={{ background: item.color }} />
          {item.name}:{' '}
          <strong>
            {typeof item.value === 'number'
              ? item.value.toLocaleString(undefined, { maximumFractionDigits: 1 })
              : item.value}
          </strong>
        </p>
      ))}
    </div>
  );
}

export function Sparkline({
  series,
  metric,
  color,
}: {
  series: AnalyticsPoint[];
  metric: AnalyticsMetric;
  color: string;
}) {
  return (
    <div aria-hidden className="h-12 w-28 shrink-0">
      <ResponsiveContainer width="100%" height="100%" minWidth={0}>
        <AreaChart data={series} accessibilityLayer={false}>
          <Area
            dataKey={metric.seriesKey}
            type="monotone"
            stroke={color}
            strokeWidth={2}
            fill={color}
            fillOpacity={0.1}
            isAnimationActive={false}
          />
        </AreaChart>
      </ResponsiveContainer>
    </div>
  );
}

export function ConsultationTrend({ data }: { data: AnalyticsDto }) {
  const id = useId().replace(/:/g, '');
  return (
    <div
      className="h-72 min-w-0"
      aria-label={`${data.granularity} consultations and completed consultations in UTC`}
    >
      <ResponsiveContainer width="100%" height="100%" minWidth={0}>
        <AreaChart
          data={data.series}
          margin={{ left: -20, right: 12, top: 16, bottom: 0 }}
          accessibilityLayer
        >
          <defs>
            <linearGradient id={id} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor={colors[0]} stopOpacity={0.25} />
              <stop offset="100%" stopColor={colors[0]} stopOpacity={0.01} />
            </linearGradient>
          </defs>
          <CartesianGrid vertical={false} stroke="var(--border)" strokeDasharray="3 3" />
          <XAxis dataKey="date" tickFormatter={dateLabel} minTickGap={32} {...axes} />
          <YAxis allowDecimals={false} {...axes} />
          <Tooltip content={<ChartTooltip />} />
          <Legend iconType="circle" wrapperStyle={{ fontSize: 12, paddingTop: 12 }} />
          <Area
            name={data.role === 'EXPERT' ? 'Attended' : 'Consultations created'}
            dataKey="consultations"
            type="monotone"
            stroke={colors[0]}
            strokeWidth={2.5}
            fill={`url(#${id})`}
            isAnimationActive={false}
          />
          <Area
            name="Completed"
            dataKey="completed"
            type="monotone"
            stroke={colors[1]}
            strokeWidth={2}
            fill={colors[1]}
            fillOpacity={0.05}
            isAnimationActive={false}
          />
        </AreaChart>
      </ResponsiveContainer>
    </div>
  );
}

export function StatusDonut({ data }: { data: AnalyticsDto }) {
  const total = data.statuses.reduce((sum, row) => sum + row.count, 0);
  return (
    <div className="flex h-full flex-col justify-center gap-2 sm:flex-row sm:items-center xl:flex-col 2xl:flex-row">
      <div className="relative h-52 w-full min-w-0 sm:w-52 xl:w-full 2xl:w-52">
        {total > 0 ? (
          <ResponsiveContainer width="100%" height="100%" minWidth={0}>
            <PieChart accessibilityLayer>
              <Pie
                data={data.statuses.map((r) => ({ ...r, name: labels[r.status] }))}
                dataKey="count"
                nameKey="name"
                cx="50%"
                cy="50%"
                innerRadius={62}
                outerRadius={86}
                paddingAngle={2}
                stroke="var(--card)"
                isAnimationActive={false}
              >
                {data.statuses.map((r, i) => (
                  <Cell key={r.status} fill={colors[i]} />
                ))}
              </Pie>
              <Tooltip content={<ChartTooltip />} />
            </PieChart>
          </ResponsiveContainer>
        ) : (
          <div className="absolute inset-0 m-auto size-44 rounded-full border-[24px] border-muted" />
        )}
        <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center">
          <strong className="text-3xl tabular-nums">{total.toLocaleString()}</strong>
          <span className="mt-1 text-xs text-muted-foreground">
            {data.role === 'EXPERT' ? 'Attended' : 'Created'} in period
          </span>
        </div>
      </div>
      <ul className="min-w-0 flex-1 space-y-3 text-xs">
        {data.statuses.map((r, i) => (
          <li key={r.status} className="flex items-center justify-between gap-3">
            <span className="flex items-center gap-2">
              <span className="size-2 rounded-full" style={{ background: colors[i] }} />
              {labels[r.status]}
            </span>
            <span className="tabular-nums text-muted-foreground">
              {r.count} · {total ? Math.round((r.count / total) * 100) : 0}%
            </span>
          </li>
        ))}
      </ul>
    </div>
  );
}

export function CaseActivityChart({ series }: { series: AnalyticsPoint[] }) {
  return (
    <div
      className="h-64 min-w-0"
      aria-label="Cases created, assignments recorded and cases completed by date, UTC"
    >
      <ResponsiveContainer width="100%" height="100%" minWidth={0}>
        <BarChart data={series} margin={{ left: -20, right: 8, top: 12 }} accessibilityLayer>
          <CartesianGrid vertical={false} stroke="var(--border)" strokeDasharray="3 3" />
          <XAxis dataKey="date" tickFormatter={dateLabel} minTickGap={36} {...axes} />
          <YAxis allowDecimals={false} {...axes} />
          <Tooltip content={<ChartTooltip />} />
          <Legend iconType="circle" wrapperStyle={{ fontSize: 12, paddingTop: 12 }} />
          <Bar
            name="Created"
            dataKey="casesCreated"
            fill={colors[0]}
            radius={[3, 3, 0, 0]}
            isAnimationActive={false}
          />
          <Bar
            name="Assigned"
            dataKey="casesAssigned"
            fill={colors[1]}
            radius={[3, 3, 0, 0]}
            isAnimationActive={false}
          />
          <Bar
            name="Completed"
            dataKey="casesCompleted"
            fill={colors[2]}
            radius={[3, 3, 0, 0]}
            isAnimationActive={false}
          />
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}
