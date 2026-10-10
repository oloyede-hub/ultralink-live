'use client';

import { useState, type ReactNode } from 'react';
import Link from 'next/link';
import {
  Activity,
  ArrowDownRight,
  ArrowUpRight,
  CalendarDays,
  ChartColumn,
  CheckCheck,
  Clock3,
  FileText,
  Info,
  Users,
  Video,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { useCurrentUser } from '@/features/auth/hook/use-current-user';
import { useGetWorkspace } from '@/features/workspace/hooks/use-getWorkspace';
import { useAuthStore } from '@/features/auth/store/auth.store';
import { useAnalytics } from './use-analytics';
import { CaseActivityChart, ConsultationTrend, Sparkline, StatusDonut } from './analytics-charts';
import type { AnalyticsDto, AnalyticsFilter, AnalyticsPerson } from './analytics.types';

const field =
  'h-10 rounded-xl border border-input bg-background px-3 text-sm text-foreground outline-none focus-visible:ring-2 focus-visible:ring-ring';
const number = (value: number, minutes = false) =>
  value.toLocaleString(undefined, { maximumFractionDigits: minutes ? 1 : 0 });
const dateTime = (value: string) =>
  new Date(value).toLocaleString(undefined, {
    month: 'short',
    day: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
    timeZone: 'UTC',
  });

function Panel({
  title,
  description,
  children,
  className = '',
}: {
  title: string;
  description?: string;
  children: ReactNode;
  className?: string;
}) {
  return (
    <section
      className={`min-w-0 rounded-2xl border border-border bg-card p-5 text-card-foreground shadow-sm ${className}`}
    >
      <h2 className="text-sm font-semibold">{title}</h2>
      {description && <p className="mt-1 text-xs leading-5 text-muted-foreground">{description}</p>}
      <div className="mt-4">{children}</div>
    </section>
  );
}

function DateFilter({
  filter,
  onChange,
  busy,
}: {
  filter: AnalyticsFilter;
  onChange: (filter: AnalyticsFilter) => void;
  busy: boolean;
}) {
  const [custom, setCustom] = useState(filter.range === 'custom');
  const [from, setFrom] = useState(filter.from || '');
  const [to, setTo] = useState(filter.to || '');
  const [error, setError] = useState('');
  return (
    <div className="flex max-w-full flex-col gap-2">
      <label className="flex items-center gap-2 text-xs text-muted-foreground">
        <CalendarDays className="size-4" /> Date range
        <select
          aria-label="Analytics date range"
          className={`${field} min-w-0 flex-1`}
          value={custom ? 'custom' : filter.range}
          onChange={(event) => {
            const range = event.target.value as AnalyticsFilter['range'];
            setCustom(range === 'custom');
            setError('');
            if (range !== 'custom') onChange({ range, page: 1 });
          }}
        >
          <option value="7">Last 7 days</option>
          <option value="30">Last 30 days</option>
          <option value="90">Last 90 days</option>
          <option value="custom">Custom dates</option>
        </select>
      </label>
      {custom && (
        <form
          className="flex flex-wrap items-end gap-2"
          onSubmit={(event) => {
            event.preventDefault();
            const days = (Date.parse(to) - Date.parse(from)) / 86400000 + 1;
            if (!from || !to || !Number.isFinite(days) || days < 1 || days > 366) {
              setError('Choose a valid range of 1–366 days.');
              return;
            }
            setError('');
            onChange({ range: 'custom', from, to, page: 1 });
          }}
        >
          <label className="flex min-w-0 flex-col gap-1 text-xs text-muted-foreground">
            From
            <input
              required
              type="date"
              className={`${field} w-40 max-w-full`}
              value={from}
              onChange={(e) => setFrom(e.target.value)}
            />
          </label>
          <label className="flex min-w-0 flex-col gap-1 text-xs text-muted-foreground">
            To
            <input
              required
              type="date"
              className={`${field} w-40 max-w-full`}
              value={to}
              onChange={(e) => setTo(e.target.value)}
            />
          </label>
          <Button type="submit" variant="outline" size="sm" disabled={busy}>
            Apply
          </Button>
        </form>
      )}
      {error && (
        <p role="alert" className="text-xs text-destructive">
          {error}
        </p>
      )}
    </div>
  );
}

function PeopleTable({
  data,
  operators = false,
}: {
  data: { items: AnalyticsPerson[]; total: number };
  operators?: boolean;
}) {
  if (!data.items.length)
    return (
      <p className="py-8 text-center text-sm text-muted-foreground">
        No recorded {operators ? 'operator' : 'expert'} activity for this period.
      </p>
    );
  return (
    <div className="overflow-x-auto">
      <table className="w-full text-left text-xs">
        <caption className="sr-only">
          {operators ? 'Operator workload' : 'Expert participation'} for the selected period
        </caption>
        <thead className="border-b border-border text-muted-foreground">
          <tr>
            <th scope="col" className="py-3 pr-4 font-medium">
              Name
            </th>
            <th scope="col" className="px-3 font-medium">
              {operators ? 'Cases created' : 'Attended'}
            </th>
            <th scope="col" className="px-3 font-medium">
              {operators ? 'Initiated' : 'Completed'}
            </th>
            <th scope="col" className="px-3 font-medium">
              {operators ? 'Completed' : 'Minutes'}
            </th>
            <th scope="col" className="pl-3 font-medium">
              Last activity (UTC)
            </th>
          </tr>
        </thead>
        <tbody>
          {data.items.map((person) => (
            <tr key={person.id} className="border-b border-border/60 last:border-0">
              <th scope="row" className="min-w-36 py-4 pr-4 font-medium">
                {person.name}
              </th>
              <td className="px-3 tabular-nums">
                {number(operators ? person.cases : person.consultations)}
              </td>
              <td className="px-3 tabular-nums">
                {number(operators ? person.consultations : person.completed)}
              </td>
              <td className="px-3 tabular-nums">
                {number(operators ? person.completed : person.minutes, !operators)}
              </td>
              <td className="whitespace-nowrap pl-3 text-muted-foreground">
                {person.lastActivity ? dateTime(person.lastActivity) : '—'}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function Report({ data, onPage }: { data: AnalyticsDto; onPage: (page: number) => void }) {
  const wide = data.scope === 'workspace';
  const icons = [Video, CheckCheck, data.role === 'OPERATOR' ? FileText : Users, Clock3];
  const pages = Math.max(
    1,
    Math.ceil(Math.max(data.experts.total, data.operators.total) / data.pageSize),
  );
  const empty =
    data.metrics.every((m) => m.value === 0) &&
    data.cases.created === 0 &&
    data.cases.assigned === 0 &&
    data.cases.completed === 0 &&
    !data.recent.length &&
    !data.upcoming.count;
  return (
    <>
      <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-muted-foreground">
        <span>
          {data.from} – {data.to} · {data.granularity === 'daily' ? 'Daily' : 'Weekly'} reporting ·
          UTC
        </span>
        <span className="rounded-full border border-primary/20 bg-primary/10 px-3 py-1 text-primary">
          {wide ? 'Workspace analytics' : 'Your activity'} · {data.role.toLowerCase()}
        </span>
      </div>
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {data.metrics.map((metric, index) => {
          const Icon = icons[index];
          const color = `var(--chart-${index + 1})`;
          return (
            <section
              key={metric.key}
              className="min-w-0 rounded-2xl border border-border bg-card p-5 shadow-sm"
            >
              <div className="flex items-center gap-3">
                <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary">
                  <Icon className="size-5" />
                </span>
                <h2 className="text-xs font-medium text-muted-foreground">{metric.label}</h2>
                <span
                  title={metric.definition}
                  tabIndex={0}
                  aria-label={metric.definition}
                  className="ml-auto text-muted-foreground"
                >
                  <Info className="size-3.5" />
                </span>
              </div>
              <div className="mt-4 flex items-end justify-between gap-2">
                <p className="text-3xl font-semibold tracking-tight tabular-nums">
                  {number(metric.value, metric.unit === 'minutes')}
                  {metric.unit === 'minutes' && (
                    <span className="ml-1 text-sm font-normal text-muted-foreground">min</span>
                  )}
                </p>
                <Sparkline series={data.series} metric={metric} color={color} />
              </div>
              <p className="mt-3 flex items-center gap-1 text-xs">
                {metric.change === null ? (
                  <span className="text-muted-foreground">No prior baseline</span>
                ) : (
                  <>
                    <span className="flex items-center gap-1 text-foreground">
                      {metric.change > 0 ? (
                        <ArrowUpRight className="size-3.5" />
                      ) : metric.change < 0 ? (
                        <ArrowDownRight className="size-3.5" />
                      ) : null}
                      {metric.change > 0 ? '+' : ''}
                      {metric.change}%
                    </span>
                    <span className="text-muted-foreground">vs. previous period</span>
                  </>
                )}
              </p>
            </section>
          );
        })}
      </div>
      {empty && (
        <div className="flex items-start gap-3 rounded-2xl border border-dashed border-border bg-card p-5">
          <ChartColumn className="mt-1 size-5 shrink-0 text-primary" />
          <div>
            <h2 className="text-sm font-semibold">No recorded activity in this period</h2>
            <p className="mt-1 text-sm text-muted-foreground">
              Try a different date range. Your charts will update as consultations and clinical
              workflows are recorded.
            </p>
          </div>
        </div>
      )}
      <div className="grid gap-4 xl:grid-cols-3">
        <Panel
          title="Consultation activity"
          description="Created or attended during the period; completed by actual end date."
          className="xl:col-span-2"
        >
          <ConsultationTrend data={data} />
        </Panel>
        <Panel
          title="Consultation status"
          description="Current status of consultations created or attended in this period."
        >
          <StatusDonut data={data} />
        </Panel>
      </div>
      <div className="grid gap-4 xl:grid-cols-3">
        <Panel
          title="Clinical workflow"
          description="Case creation, recorded assignment dates and actual case closure dates."
          className="xl:col-span-2"
        >
          <CaseActivityChart series={data.series} />
          <div className="mt-4 grid grid-cols-2 gap-3 border-t border-border pt-4 sm:grid-cols-4">
            {[
              ['Created', data.cases.created],
              ['Assigned', data.cases.assigned],
              ['Completed', data.cases.completed],
              ['Awaiting assignment', data.cases.awaiting],
            ].map(([label, value]) => (
              <div key={label}>
                <p className="text-xs text-muted-foreground">{label}</p>
                <p className="mt-1 text-lg font-semibold tabular-nums">{value}</p>
              </div>
            ))}
          </div>
          <p className="mt-3 text-xs leading-5 text-muted-foreground">
            Awaiting assignment: cases created in this period that are still open with no pending or
            accepted assignment. Active cases from this cohort: {data.cases.active}.
          </p>
        </Panel>
        <Panel
          title="Reading your report"
          description="Definitions that keep your analytics accurate."
        >
          <ul className="space-y-5 text-xs leading-5 text-muted-foreground">
            <li className="flex gap-3">
              <Clock3 className="mt-0.5 size-4 shrink-0 text-primary" />
              <span>
                {data.durationCoverage.measured} completed sessions have valid duration records.{' '}
                {data.durationCoverage.excluded > 0
                  ? `${data.durationCoverage.excluded} excluded because start/end times are missing or invalid.`
                  : 'Incomplete sessions are excluded from duration averages.'}
              </span>
            </li>
            <li className="flex gap-3">
              <Users className="mt-0.5 size-4 shrink-0 text-primary" />
              <span>
                {wide
                  ? 'Experts count only after joining a session. Invitations and case assignments do not count as participation.'
                  : 'This report is limited to your participation, case workload and scheduling activity in this workspace.'}
              </span>
            </li>
            <li className="flex gap-3">
              <FileText className="mt-0.5 size-4 shrink-0 text-primary" />
              <span>
                Ending a consultation does not mark a case completed. Only completed cases with a
                recorded closure date count.
              </span>
            </li>
            <li className="flex gap-3">
              <CalendarDays className="mt-0.5 size-4 shrink-0 text-primary" />
              <span>
                {data.upcoming.count} upcoming collaborations within the selected dates.
                {data.upcoming.nextAt
                  ? ` Next: ${dateTime(data.upcoming.nextAt)} UTC.`
                  : ' Use custom dates to include future schedules.'}
              </span>
            </li>
          </ul>
        </Panel>
      </div>
      <div className="grid gap-4 2xl:grid-cols-2">
        {(wide || data.role === 'EXPERT') && (
          <Panel
            title={wide ? 'Expert participation' : 'Your consultation participation'}
            description="Actual joins, completed sessions and full session minutes; excludes invitations."
          >
            <PeopleTable data={data.experts} />
          </Panel>
        )}
        {(wide || data.role === 'OPERATOR') && (
          <Panel
            title={wide ? 'Operator workload' : 'Your operator workload'}
            description="Cases created and sessions initiated by each operator; completion is an ended consultation."
          >
            <PeopleTable data={data.operators} operators />
          </Panel>
        )}
      </div>
      {(pages > 1 || data.page > 1) && (
        <nav
          aria-label="Analytics table pages"
          className="flex items-center justify-end gap-3 text-xs text-muted-foreground"
        >
          <Button
            variant="outline"
            size="sm"
            disabled={data.page === 1}
            onClick={() => onPage(data.page - 1)}
          >
            Previous
          </Button>
          <span>
            Page {data.page} of {Math.max(pages, data.page)}
          </span>
          <Button
            variant="outline"
            size="sm"
            disabled={data.page >= pages}
            onClick={() => onPage(data.page + 1)}
          >
            Next
          </Button>
        </nav>
      )}
      <Panel
        title="Recent recorded activity"
        description="Latest case and consultation records in the selected period. All times UTC."
      >
        {!data.recent.length ? (
          <p className="py-6 text-center text-sm text-muted-foreground">
            No recent activity for this date range.
          </p>
        ) : (
          <ul className="divide-y divide-border">
            {data.recent.map((item, index) => (
              <li key={`${item.id}-${item.kind}-${index}`} className="flex items-center gap-3 py-3">
                <span className="flex size-9 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary">
                  {item.kind.startsWith('Case') ? (
                    <FileText className="size-4" />
                  ) : (
                    <Video className="size-4" />
                  )}
                </span>
                <div className="min-w-0 flex-1">
                  <p className="text-xs font-medium">{item.kind}</p>
                  <p className="mt-1 truncate text-xs text-muted-foreground">
                    {item.href ? (
                      <Link href={item.href} className="text-primary hover:underline">
                        {item.reference || 'View clinical case'}
                      </Link>
                    ) : (
                      'Recorded consultation activity'
                    )}
                  </p>
                </div>
                <time dateTime={item.at} className="text-right text-xs text-muted-foreground">
                  {dateTime(item.at)}
                </time>
              </li>
            ))}
          </ul>
        )}
      </Panel>
    </>
  );
}

function WorkspaceAnalytics({
  workspaceId,
  userId,
  role,
  name,
}: {
  workspaceId: string;
  userId: string;
  role: string;
  name: string;
}) {
  const [filter, setFilter] = useState<AnalyticsFilter>({ range: '30', page: 1 });
  const query = useAnalytics(workspaceId, userId, role, filter);
  return (
    <div className="mx-auto max-w-screen-2xl space-y-5 pb-8">
      <header className="flex flex-col justify-between gap-5 lg:flex-row lg:items-start">
        <div>
          <p className="mb-2 flex items-center gap-2 text-xs font-medium text-primary">
            <Activity className="size-4" />
            {name}
          </p>
          <h1 className="text-2xl font-semibold tracking-tight">Analytics</h1>
          <p className="mt-2 max-w-xl text-sm leading-6 text-muted-foreground">
            Track consultation activity, clinical workflows and collaboration performance.
          </p>
        </div>
        <DateFilter filter={filter} onChange={setFilter} busy={query.isFetching} />
      </header>
      {query.isError ? (
        <div role="alert" className="rounded-2xl border border-border bg-card p-6">
          <h2 className="font-semibold">Analytics could not be loaded</h2>
          <p className="mt-2 text-sm text-muted-foreground">
            Check your workspace access and date range, then try again.
          </p>
          <Button className="mt-4" variant="outline" size="sm" onClick={() => void query.refetch()}>
            Retry
          </Button>
        </div>
      ) : query.isPending ? (
        <div role="status" aria-label="Loading analytics" className="space-y-4">
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
            {[0, 1, 2, 3].map((i) => (
              <div
                key={i}
                className="h-44 animate-pulse rounded-2xl border border-border bg-muted"
              />
            ))}
          </div>
          <div className="h-80 animate-pulse rounded-2xl border border-border bg-muted" />
        </div>
      ) : (
        <Report data={query.data} onPage={(page) => setFilter({ ...filter, page })} />
      )}
    </div>
  );
}

export function AnalyticsDashboard() {
  const user = useCurrentUser();
  const workspace = useGetWorkspace(Boolean(user.data && user.data.role !== 'SUPER_ADMIN'));
  const currentWorkspace = useAuthStore((state) => state.currentWorkspace);
  const currentMember = useAuthStore((state) => state.currentMember);
  const selectedWorkspace = currentWorkspace ?? workspace.data?.workspace;
  const selectedMember = currentWorkspace ? currentMember : workspace.data?.member;
  if (
    user.isPending ||
    (user.data && user.data.role !== 'SUPER_ADMIN' && !currentWorkspace && workspace.isPending)
  )
    return (
      <p role="status" className="p-6 text-sm text-muted-foreground">
        Loading your workspace…
      </p>
    );
  if (user.data?.role === 'SUPER_ADMIN')
    return (
      <div className="rounded-2xl border border-border bg-card p-6">
        <h1 className="text-2xl font-semibold">Platform analytics</h1>
        <p className="mt-2 text-sm text-muted-foreground">
          Platform reporting is available in the administrator dashboard.
        </p>
        <Button asChild className="mt-4">
          <Link href="/dashboard">Open platform dashboard</Link>
        </Button>
      </div>
    );
  if (user.isError || workspace.isError)
    return (
      <div role="alert" className="p-6">
        <p>Workspace details could not be loaded.</p>
        <Button
          className="mt-3"
          variant="outline"
          onClick={() => {
            void user.refetch();
            void workspace.refetch();
          }}
        >
          Retry
        </Button>
      </div>
    );
  if (!selectedWorkspace || !selectedMember || !user.data)
    return (
      <div className="rounded-2xl border border-border bg-card p-6">
        <h1 className="text-xl font-semibold">Select a workspace</h1>
        <p className="mt-2 text-sm text-muted-foreground">
          Choose a workspace with an active membership to view analytics.
        </p>
      </div>
    );
  return (
    <WorkspaceAnalytics
      key={`${selectedWorkspace.id}-${selectedMember.role}`}
      workspaceId={selectedWorkspace.id}
      userId={user.data.id}
      role={selectedMember.role}
      name={selectedWorkspace.name}
    />
  );
}
