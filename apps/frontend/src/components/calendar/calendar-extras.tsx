import Link from 'next/link';
import { CalendarDays, Clock, FileText, Plus, Users, Video, Zap, Bell } from 'lucide-react';
import { Card } from '@/components/shared/Card/card';
import { Button } from '@/components/ui/button';
import { useNotifications } from '@/features/notifications/hooks/useNotifications';
import type { CalendarEvent } from './calendar.api';
import { timeLabel } from './calendar-dates';

export function CalendarStats({ events, now }: { events: CalendarEvent[]; now: Date }) {
  const upcoming = events.filter(
    (event) => new Date(event.startAt) > now && ['pending', 'confirmed'].includes(event.status),
  );
  const stats = [
    {
      label: 'Upcoming Events',
      count: upcoming.length,
      icon: CalendarDays,
      color: 'text-primary bg-primary/10',
    },
    {
      label: 'Live Collaborations',
      count: events.filter((event) => event.status === 'active').length,
      icon: Video,
      color: 'text-success bg-success/10',
    },
    {
      label: 'Expert Assignments',
      count: events.filter((event) => ['CASE_ASSIGNMENT'].includes(event.type)).length,
      icon: Users,
      color: 'text-primary bg-primary/10',
    },
    {
      label: 'Pending Confirmation',
      count: upcoming.filter((event) => event.status === 'pending').length,
      icon: Clock,
      color: 'text-warning bg-warning/10',
    },
  ];
  return (
    <section aria-label="Calendar summary" className="space-y-2">
      <div className="grid grid-cols-2 gap-3 xl:grid-cols-4">
        {stats.map(({ label, count, icon: Icon, color }) => (
          <Card key={label} variant="outline" className="flex items-center gap-3 p-3">
            <span className={`rounded-lg p-2 ${color}`}>
              <Icon className="size-5" />
            </span>
            <div>
              <p className="text-lg font-semibold tabular-nums">{count}</p>
              <p className="text-xs text-muted-foreground">{label}</p>
            </div>
          </Card>
        ))}
      </div>
      <p className="text-xs text-muted-foreground">
        Counts reflect the displayed date range and filters. Undated assignments are excluded.
      </p>
    </section>
  );
}

export function CalendarExtras({
  workspaceId,
  canCreate,
  onSchedule,
  onLive,
}: {
  workspaceId: string;
  canCreate: boolean;
  onSchedule: () => void;
  onLive: () => void;
}) {
  const { notifications, isLoading, isError, refetch } = useNotifications();
  const activity = notifications
    .filter((item) => item.data?.workspaceId === workspaceId)
    .slice(0, 3);
  return (
    <div className="grid gap-4 lg:grid-cols-2">
      <Card variant="outline" className="space-y-3 p-4">
        <h2 className="text-sm font-semibold">Recent Activity</h2>
        {isLoading ? (
          <p role="status" className="text-sm text-muted-foreground">
            Loading activity...
          </p>
        ) : isError ? (
          <Button variant="link" onClick={() => void refetch()}>
            Retry loading activity
          </Button>
        ) : !activity.length ? (
          <p className="py-4 text-sm text-muted-foreground">
            No recent notifications in this workspace.
          </p>
        ) : (
          activity.map((item) => {
            const href = item.data?.href;
            const content = (
              <>
                <Bell className="mt-1 size-4 shrink-0 text-primary" />
                <span>
                  <span className="block text-xs font-medium">{item.title}</span>
                  <span className="mt-1 block text-xs text-muted-foreground">{item.body}</span>
                  <span className="mt-1 block text-[10px] text-muted-foreground">
                    {new Date(item.createdAt).toLocaleDateString()} · {timeLabel(item.createdAt)}
                  </span>
                </span>
              </>
            );
            return typeof href === 'string' &&
              href.startsWith('/dashboard/') &&
              !href.includes('\\') ? (
              <Link key={item.id} href={href} className="flex gap-3 rounded-md p-2 hover:bg-muted">
                {content}
              </Link>
            ) : (
              <div key={item.id} className="flex gap-3 p-2">
                {content}
              </div>
            );
          })
        )}
      </Card>
      <Card variant="outline" className="space-y-4 p-4">
        <h2 className="text-sm font-semibold">Quick Actions</h2>
        <div className="grid gap-3 sm:grid-cols-2">
          {canCreate && (
            <>
              <Button
                variant="outline"
                className="justify-start text-xs"
                leftIcon={<Video />}
                onClick={onSchedule}
              >
                Schedule Collaboration
              </Button>
              <Button
                variant="outline"
                className="justify-start text-xs"
                leftIcon={<Zap />}
                onClick={onLive}
              >
                Request Live Expert
              </Button>
              <Button
                asChild
                variant="outline"
                className="justify-start text-xs"
                leftIcon={<Plus />}
              >
                <Link href="/dashboard/create-case">Create New Case</Link>
              </Button>
            </>
          )}
          <Button
            asChild
            variant="outline"
            className="justify-start text-xs"
            leftIcon={<FileText />}
          >
            <Link href="/dashboard/cases">View Clinical Cases</Link>
          </Button>
        </div>
      </Card>
    </div>
  );
}
