import Link from 'next/link';
import {
  DashboardSection,
  SectionState,
  QuietState,
  caseHref,
  dateTime,
  focusClass,
} from '../dashboard-section';
import { ScheduleAction } from '../schedule-action';
import type { OperatorSectionProps } from './operator-dashboard.types';
export function UpcomingCollaborations({ data, loading, failed, retry }: OperatorSectionProps) {
  const items = data?.upcomingCollaborations;
  return (
    <DashboardSection title="Upcoming Collaborations" href="/calendar" linkLabel="View Calendar">
      <SectionState loading={loading} failed={failed || items === null} retry={retry} rows={4}>
        {items?.length ? (
          <ol className="divide-y divide-border">
            {items.map((item) => (
              <li key={item.kind + item.id} className="flex gap-3 py-4 first:pt-0">
                <span
                  aria-hidden
                  className={`mt-1.5 size-2 shrink-0 rounded-full ${item.kind === 'session' ? 'bg-success' : 'bg-primary'}`}
                />
                <div className="min-w-0 flex-1">
                  <Link
                    href={caseHref(item.workspaceId, item.caseId)}
                    className={`rounded text-sm font-semibold ${focusClass}`}
                  >
                    {item.examination}
                  </Link>
                  <p className="mt-1 text-xs text-muted-foreground">{item.caseReference}</p>
                  <p className="mt-1 text-xs text-muted-foreground">
                    {item.experts.map((e) => e.name).join(', ') || 'Expert not assigned'}
                  </p>
                  <p className="my-2 text-xs text-muted-foreground">
                    {item.kind === 'session'
                      ? item.status === 'ACTIVE'
                        ? 'Live now'
                        : 'Waiting room'
                      : item.startsAt
                        ? `${dateTime(item.startsAt)} WAT`
                        : 'Time pending'}
                  </p>
                  <ScheduleAction item={item} />
                </div>
              </li>
            ))}
          </ol>
        ) : (
          <QuietState>
            No collaborations scheduled.
            <Link href="/calendar" className={`text-primary ${focusClass}`}>
              View Calendar
            </Link>
          </QuietState>
        )}
      </SectionState>
    </DashboardSection>
  );
}
