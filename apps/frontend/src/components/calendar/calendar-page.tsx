'use client';

import { useEffect, useState, useSyncExternalStore } from 'react';
import { keepPreviousData, useQuery } from '@tanstack/react-query';
import { CalendarDays, Plus } from 'lucide-react';
import { SectionHeader } from '@/components/shared/SectionHeader/section-header';
import { EmptyState } from '@/components/shared/EmptyState/empty-state';
import { Card } from '@/components/shared/Card/card';
import { LoadingSpinner } from '@/components/shared/LoadingSpinner/loading-spiner';
import { Button } from '@/components/ui/button';
import { useCasePermissions } from '@/features/clinical-case/use-case-permissions';
import { useCollaborationUpdates } from '@/features/live-collaboration/hooks/use-collaboration-updates';
import { collaborationError } from '@/features/live-collaboration/lib/collaboration.utils';
import { getCalendar, type CalendarScope, type CalendarView } from './calendar.api';
import { calendarRange, dayKey, wallDate } from './calendar-dates';
import { useAuthStore } from '@/features/auth/store/auth.store';
import { CalendarTabs, CalendarToolbar } from './calendar-toolbar';
import { CalendarViews } from './calendar-views';
import { CalendarSidebar } from './calendar-sidebar';
import { CalendarStats, CalendarExtras } from './calendar-extras';
import { CalendarEventDialog } from './calendar-event-dialog';
import { CollaborationCasePicker } from '@/components/clinical-cases/collaboration-case-picker';

const subscribeMobile = (callback: () => void) => {
  const media = window.matchMedia('(max-width: 767px)');
  media.addEventListener('change', callback);
  return () => media.removeEventListener('change', callback);
};
const mobileSnapshot = () => window.matchMedia('(max-width: 767px)').matches;

function WorkspaceCalendar({
  workspaceId,
  canCreate,
}: {
  workspaceId: string;
  canCreate: boolean;
}) {
  const mobile = useSyncExternalStore(subscribeMobile, mobileSnapshot, () => false);
  const savedTimezone = useAuthStore((s) => s.profile?.timezone);
  const timezone = savedTimezone || Intl.DateTimeFormat().resolvedOptions().timeZone;
  const [chosenView, setView] = useState<CalendarView | null>(null);
  const view = chosenView || (mobile ? 'list' : 'week');
  const [date, setDate] = useState(() => dayKey(wallDate(new Date(), timezone))),
    [scope, setScope] = useState<CalendarScope>('mine');
  const [type, setType] = useState(''),
    [status, setStatus] = useState('');
  const [selected, setSelected] = useState<string | null>(null);
  const [picker, setPicker] = useState<'schedule-collaboration' | 'request-live-expert' | null>(
    null,
  );
  const [now, setNow] = useState(() => new Date());
  useEffect(() => {
    const timer = window.setInterval(() => setNow(new Date()), 60_000);
    return () => window.clearInterval(timer);
  }, []);
  useCollaborationUpdates(workspaceId);
  const range = calendarRange(date, view, timezone);
  const params = {
    start: range.start.toISOString(),
    end: range.end.toISOString(),
    scope,
    ...(type ? { type } : {}),
    ...(status ? { status } : {}),
  };
  const query = useQuery({
    queryKey: ['calendar', workspaceId, params],
    queryFn: ({ signal }) => getCalendar(workspaceId, params, signal),
    placeholderData: keepPreviousData,
    staleTime: 30_000,
    refetchInterval: 30_000,
  });
  const events = query.data?.events || [];
  const event = query.isError ? undefined : events.find((item) => item.id === selected);
  const schedule = () => setPicker('schedule-collaboration');
  return (
    <div className="mx-auto w-full max-w-screen-2xl space-y-5 pb-8">
      <SectionHeader
        title="Calendar"
        description="View and manage your scheduled collaborations, expert assignments, and case-related events."
        action={
          canCreate && (
            <Button leftIcon={<Plus />} onClick={schedule}>
              Schedule Collaboration
            </Button>
          )
        }
      />
      <CalendarTabs scope={scope} onChange={setScope} />
      <div className="grid items-start gap-4 xl:grid-cols-[minmax(0,1fr)_19rem]">
        <main className="min-w-0 space-y-4">
          <Card variant="outline">
            <CalendarToolbar
              date={date}
              view={view}
              type={type}
              status={status}
              onDate={setDate}
              onView={setView}
              onType={setType}
              onStatus={setStatus}
            />
            <div className="flex min-h-8 items-center justify-between gap-2 px-3 py-1 text-xs text-muted-foreground">
              <span>Timezone: {timezone}</span>
              <span role="status">
                {query.isFetching && !query.isPending ? 'Updating events…' : ''}
              </span>
            </div>
            <section aria-label="Calendar events" aria-busy={query.isFetching}>
              {query.isPending ? (
                <div className="flex min-h-120 items-center justify-center gap-3">
                  <LoadingSpinner />
                  <span className="text-sm">Loading calendar...</span>
                </div>
              ) : query.isError ? (
                <EmptyState
                  title="Unable to load calendar"
                  description={collaborationError(query.error)}
                  action={<Button onClick={() => void query.refetch()}>Try again</Button>}
                />
              ) : (
                <>
                  {!events.length && (
                    <EmptyState
                      className="m-4 border-0 py-6"
                      icon={<CalendarDays />}
                      title={`No events scheduled for this ${view === 'list' ? 'period' : view}.`}
                      description={
                        canCreate
                          ? 'Schedule a collaboration or adjust your filters to get started.'
                          : 'Your permitted scheduled collaborations will appear here.'
                      }
                      action={
                        canCreate && <Button onClick={schedule}>Schedule Collaboration</Button>
                      }
                    />
                  )}
                  <CalendarViews
                    timezone={timezone}
                    events={events}
                    date={date}
                    view={view}
                    now={now}
                    onSelect={(item) => setSelected(item.id)}
                    onDate={(value) => {
                      setDate(value);
                      if (view === 'month') setView('day');
                    }}
                  />
                </>
              )}
            </section>
          </Card>
          {query.data && !query.isError && <CalendarStats events={events} now={now} />}
          <CalendarExtras
            workspaceId={workspaceId}
            canCreate={canCreate}
            onSchedule={schedule}
            onLive={() => setPicker('request-live-expert')}
          />
        </main>
        {!query.isError && (
          <details open={!mobile} className="min-w-0">
            <summary className="mb-3 cursor-pointer rounded-lg border border-border bg-card p-3 text-sm font-semibold xl:hidden">
              Schedule overview
            </summary>
            <CalendarSidebar
              timezone={timezone}
              date={date}
              events={events}
              onDate={setDate}
              onSelect={(item) => setSelected(item.id)}
              onList={() => setView('list')}
            />
          </details>
        )}
      </div>
      {event && (
        <CalendarEventDialog
          key={event.id}
          event={event}
          timezone={timezone}
          onClose={() => setSelected(null)}
        />
      )}
      {picker && canCreate && (
        <CollaborationCasePicker
          workspaceId={workspaceId}
          action={picker}
          onClose={() => setPicker(null)}
        />
      )}
    </div>
  );
}

export function CalendarPage() {
  const { workspaceId, canCreate } = useCasePermissions();
  if (!workspaceId)
    return (
      <EmptyState
        title="Choose a workspace"
        description="Select a workspace from the sidebar to view its calendar."
      />
    );
  return <WorkspaceCalendar key={workspaceId} workspaceId={workspaceId} canCreate={canCreate} />;
}
