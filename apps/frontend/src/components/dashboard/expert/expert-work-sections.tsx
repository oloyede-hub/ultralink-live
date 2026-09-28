import { ScheduleAction } from '../schedule-action';
import Link from 'next/link';
import { Building2, ChevronRight, FileCheck2, Video } from 'lucide-react';
import { StatusBadge } from '@/components/shared/StatusBadge/status-badge';
import { roomHref, requestHref } from '@/components/collaboration-hub/hub.utils';
import {
  caseHref,
  DashboardSection,
  dateTime,
  focusClass,
  SectionState,
} from '../dashboard-section';
import { AssignmentStatus } from './expert-case-presentation';
import { expertTime, type ExpertSectionProps } from './expert-dashboard.types';

export function ExpertTodaySchedule({ data, loading, failed, retry }: ExpertSectionProps) {
  const items = data?.todaysSchedule;
  return (
    <DashboardSection title="Today's Schedule" href="/calendar" linkLabel="View Calendar">
      <SectionState loading={loading} failed={failed || items === null} retry={retry} rows={4}>
        {items?.length ? (
          <>
            <p className="mb-3 text-xs text-muted-foreground">West Africa Time (WAT)</p>
            <ol className="space-y-4">
              {items.map((item) => (
                <li key={item.kind + item.id} className="flex gap-3">
                  <time
                    className="w-12 shrink-0 pt-1 text-xs tabular-nums text-muted-foreground"
                    dateTime={item.startsAt || undefined}
                  >
                    {item.startsAt ? expertTime(item.startsAt) : 'Live'}
                  </time>
                  <div className="relative min-w-0 flex-1 border-l border-primary/20 pl-4">
                    <span
                      aria-hidden
                      className="absolute -left-1 top-2 size-2 rounded-full bg-primary"
                    />
                    <Link
                      href={caseHref(item.workspaceId, item.caseId)}
                      className={`rounded text-sm font-semibold ${focusClass}`}
                    >
                      {item.examination}
                    </Link>
                    <p className="mt-1 text-xs text-muted-foreground">{item.caseReference}</p>
                    <p className="my-2 flex gap-1 text-xs leading-5 text-muted-foreground">
                      <Building2 aria-hidden className="mt-1 size-3 shrink-0" />
                      {item.workspaceName}
                    </p>
                    <div className="flex flex-wrap items-center gap-2">
                      <ScheduleAction item={item} />
                      {item.canRespond && (
                        <Link
                          href={requestHref(item)}
                          className={`rounded text-xs text-primary ${focusClass}`}
                        >
                          Review request
                        </Link>
                      )}
                    </div>
                  </div>
                </li>
              ))}
            </ol>
          </>
        ) : (
          <p className="py-3 text-sm text-muted-foreground">
            No collaborations scheduled for today.
          </p>
        )}
      </SectionState>
    </DashboardSection>
  );
}
export function PendingReviews({ workspaceId, data, loading, failed, retry }: ExpertSectionProps) {
  const items = data?.pendingReviews;
  return (
    <DashboardSection title="Pending Reviews" href="#expert-assigned-cases">
      <SectionState loading={loading} failed={failed || items === null} retry={retry} rows={4}>
        {items?.length ? (
          <ul className="divide-y divide-border">
            {items.map((item) => (
              <li key={item.id}>
                <Link
                  href={caseHref(workspaceId, item.id)}
                  className={`flex items-center gap-3 rounded-lg py-3 hover:bg-primary/5 ${focusClass}`}
                >
                  <div className="flex size-11 shrink-0 items-center justify-center rounded-lg bg-primary/5 text-primary">
                    <FileCheck2 aria-hidden className="size-5" />
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="text-xs font-semibold">{item.reference || 'Clinical case'}</p>
                    <p className="mt-1 text-xs">{item.examination}</p>
                    <p className="mt-1 text-xs text-muted-foreground">{item.workspaceName}</p>
                    <div className="mt-2">
                      <AssignmentStatus item={item} />
                    </div>
                    <p className="mt-1 text-xs text-muted-foreground">
                      Assigned {dateTime(item.assignedAt)} WAT
                    </p>
                  </div>
                  <ChevronRight aria-hidden className="size-4 shrink-0 text-muted-foreground" />
                </Link>
              </li>
            ))}
          </ul>
        ) : (
          <p className="py-3 text-sm text-muted-foreground">You&apos;re all caught up.</p>
        )}
      </SectionState>
    </DashboardSection>
  );
}
export function RecentCollaborations({ data, loading, failed, retry }: ExpertSectionProps) {
  const items = data?.recentCollaborations;
  return (
    <DashboardSection title="Recent Collaborations" href="/dashboard/live-collaboration">
      <SectionState loading={loading} failed={failed || items === null} retry={retry} rows={3}>
        {items?.length ? (
          <ul className="divide-y divide-border">
            {items.map((item) => (
              <li key={item.id}>
                <Link
                  href={
                    item.canViewSession ? roomHref(item) : caseHref(item.workspaceId, item.caseId)
                  }
                  className={`flex items-start gap-3 rounded-lg py-3 hover:bg-primary/5 ${focusClass}`}
                >
                  <div className="flex size-12 shrink-0 items-center justify-center rounded-xl bg-primary/5 text-primary">
                    <Video aria-hidden className="size-5" />
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="text-sm font-semibold">{item.caseReference}</p>
                    <p className="mt-1 text-xs">{item.examination}</p>
                    <p className="mt-1 text-xs text-muted-foreground">{item.workspaceName}</p>
                    <p className="mt-2 text-xs leading-5 text-muted-foreground">
                      {item.requesterName || 'Clinical team'} &rarr;{' '}
                      {item.experts.map((e) => e.name).join(', ') || 'Expert'}
                    </p>
                    <div className="mt-2 flex flex-wrap items-center gap-2">
                      <StatusBadge dot={false} size="sm" variant="success">
                        Completed
                      </StatusBadge>
                      {item.endsAt && (
                        <time className="text-xs text-muted-foreground" dateTime={item.endsAt}>
                          {dateTime(item.endsAt)} WAT
                        </time>
                      )}
                    </div>
                  </div>
                  <ChevronRight
                    aria-hidden
                    className="mt-1 size-4 shrink-0 text-muted-foreground"
                  />
                </Link>
              </li>
            ))}
          </ul>
        ) : (
          <p className="py-3 text-sm text-muted-foreground">No completed collaborations yet.</p>
        )}
      </SectionState>
    </DashboardSection>
  );
}
