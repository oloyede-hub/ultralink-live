import { useEffect, useState } from 'react';
import Link from 'next/link';
import { CircleAlert, Clock3, Video } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { StatusBadge } from '@/components/shared/StatusBadge/status-badge';
import type { OwnerDashboardDto } from './owner-dashboard.types';
import {
  CasePeople,
  caseHref,
  DashboardSection,
  focusClass,
  QuietState,
  SectionState,
} from './dashboard-section';

type SectionProps = {
  workspaceId: string;
  data?: Pick<OwnerDashboardDto, 'activeCollaborations' | 'attentionCases' | 'todaysSchedule'>;
  loading: boolean;
  failed: boolean;
  retry: () => void;
};

function Elapsed({ date, prefix = '' }: { date: string; prefix?: string }) {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const timer = window.setInterval(() => setNow(Date.now()), 60_000);
    return () => window.clearInterval(timer);
  }, []);
  const minutes = Math.max(0, Math.floor((now - new Date(date).getTime()) / 60_000));
  return (
    <span
      title={new Date(date).toLocaleString()}
      className="text-xs tabular-nums text-muted-foreground"
    >
      {prefix}
      {minutes < 60
        ? `${minutes} min`
        : minutes < 1440
          ? `${Math.floor(minutes / 60)} hr`
          : `${Math.floor(minutes / 1440)} days`}
    </span>
  );
}

export function ActiveCollaborations({ workspaceId, data, loading, failed, retry }: SectionProps) {
  const items = data?.activeCollaborations;
  return (
    <DashboardSection title="Active Collaborations" href="/dashboard/live-collaboration">
      <SectionState loading={loading} failed={failed || items === null} retry={retry} rows={2}>
        {items?.length ? (
          <div className="space-y-3">
            {items.map((item) => (
              <div key={item.sessionId} className="rounded-xl border border-primary/10 p-3">
                <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                  <StatusBadge variant="success" size="sm">
                    LIVE
                  </StatusBadge>
                  {item.startedAt && (
                    <span className="flex items-center gap-1">
                      <Clock3 aria-hidden className="size-3 text-muted-foreground" />
                      <Elapsed date={item.startedAt} />
                    </span>
                  )}
                </div>
                <div className="flex items-center gap-3">
                  <div className="min-w-0 flex-1">
                    <Link
                      className={`rounded text-sm font-semibold ${focusClass}`}
                      href={caseHref(workspaceId, item.id)}
                    >
                      {item.reference || 'Clinical case'}
                    </Link>
                    <p className="mt-0.5 text-sm text-muted-foreground">{item.examination}</p>
                  </div>
                  <Button asChild size="sm" variant="outline">
                    <Link href={caseHref(workspaceId, item.id)}>
                      View <Video aria-hidden className="size-3.5" />
                    </Link>
                  </Button>
                </div>
                <CasePeople item={item} />
              </div>
            ))}
          </div>
        ) : (
          <QuietState>
            <Video aria-hidden className="size-7 text-primary/60" />
            No live collaborations right now.
          </QuietState>
        )}
      </SectionState>
    </DashboardSection>
  );
}

export function AttentionCases({ workspaceId, data, loading, failed, retry }: SectionProps) {
  const items = data?.attentionCases;
  return (
    <DashboardSection title="Cases Needing Attention" href="/dashboard/cases">
      <SectionState loading={loading} failed={failed || items === null} retry={retry} rows={4}>
        {items?.length ? (
          <div className="space-y-2">
            {items.map((item) => (
              <Link
                key={item.id}
                href={caseHref(workspaceId, item.id)}
                className={`flex items-start gap-3 rounded-xl border border-primary/10 p-3 transition-colors hover:bg-primary/5 ${focusClass}`}
              >
                <CircleAlert
                  aria-hidden
                  className={`mt-1 size-4 shrink-0 ${['HIGH', 'EMERGENCY'].includes(item.priority) ? 'text-destructive' : 'text-amber-600'}`}
                />
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <p className="text-xs font-semibold">{item.reference || 'Clinical case'}</p>
                    <StatusBadge
                      dot={false}
                      size="sm"
                      variant={['HIGH', 'EMERGENCY'].includes(item.priority) ? 'danger' : 'neutral'}
                    >
                      {item.priority === 'NORMAL'
                        ? 'Routine'
                        : item.priority === 'EMERGENCY'
                          ? 'Emergency'
                          : item.priority === 'HIGH'
                            ? 'High'
                            : 'Low'}
                    </StatusBadge>
                  </div>
                  <p className="mt-1 text-xs text-muted-foreground">{item.examination}</p>
                  <p className="mt-1 text-xs text-amber-700">{item.reason}</p>
                  <Elapsed date={item.since} prefix="Updated " />
                </div>
              </Link>
            ))}
          </div>
        ) : (
          <QuietState>Everything is up to date.</QuietState>
        )}
      </SectionState>
    </DashboardSection>
  );
}

export function TodaySchedule({ workspaceId, data, loading, failed, retry }: SectionProps) {
  const items = data?.todaysSchedule;
  return (
    <DashboardSection title="Today's Schedule" href="/calendar" linkLabel="View Calendar">
      <SectionState loading={loading} failed={failed || items === null} retry={retry} rows={4}>
        {items?.length ? (
          <div>
            <p className="mb-3 text-xs text-muted-foreground">West Africa Time (WAT)</p>
            <ol className="space-y-4">
              {items.map((item) => (
                <li key={item.collaborationId}>
                  <Link
                    href={caseHref(workspaceId, item.id)}
                    className={`flex gap-3 rounded-lg ${focusClass}`}
                  >
                    <time
                      dateTime={item.startsAt}
                      className="w-16 shrink-0 pt-0.5 text-xs tabular-nums text-muted-foreground"
                    >
                      {new Date(item.startsAt).toLocaleTimeString('en-GB', {
                        hour: '2-digit',
                        minute: '2-digit',
                        timeZone: 'Africa/Lagos',
                      })}
                    </time>
                    <div className="relative min-w-0 flex-1 border-l border-primary/20 pl-4">
                      <span
                        aria-hidden
                        className="absolute -left-1 top-1 size-2 rounded-full bg-primary"
                      />
                      <p className="text-xs font-semibold">{item.examination}</p>
                      <p className="mt-1 text-xs text-muted-foreground">
                        {item.reference || 'Clinical case'}
                      </p>
                      <CasePeople item={item} />
                      <StatusBadge
                        dot={false}
                        size="sm"
                        variant={
                          ['Live', 'Completed'].includes(item.scheduleStatus)
                            ? 'success'
                            : item.scheduleStatus === 'Confirmed'
                              ? 'primary'
                              : 'warning'
                        }
                      >
                        {item.scheduleStatus}
                      </StatusBadge>
                    </div>
                  </Link>
                </li>
              ))}
            </ol>
          </div>
        ) : (
          <QuietState>No collaborations scheduled for today.</QuietState>
        )}
      </SectionState>
    </DashboardSection>
  );
}
