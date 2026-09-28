import { CalendarDays, FolderOpen, UserRoundSearch, Video } from 'lucide-react';
import { DashboardMetricCard } from '../dashboard-metric-card';
import type { OperatorSectionProps } from './operator-dashboard.types';
export function OperatorMetrics({ data, loading, failed, retry }: OperatorSectionProps) {
  const m = data?.metrics;
  const items = [
    {
      title: 'My Cases',
      value: m?.myCases,
      detail: `${m?.inProgressCases ?? ''} in progress`,
      Icon: FolderOpen,
    },
    {
      title: "Today's Cases",
      value: m?.todaysCases,
      detail: `${m?.completedToday ?? ''} completed / ${m?.remainingToday ?? ''} remaining`,
      Icon: CalendarDays,
    },
    {
      title: 'Awaiting Expert',
      value: m?.awaitingExpert,
      detail: m?.awaitingExpert ? 'Needs attention' : 'No cases waiting',
      Icon: UserRoundSearch,
    },
    {
      title: 'Live / Scheduled',
      value: m ? m.liveSessions + m.scheduledSessions : undefined,
      detail: `${m?.liveSessions ?? ''} open live / ${m?.scheduledSessions ?? ''} upcoming`,
      Icon: Video,
    },
  ];
  return (
    <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
      {items.map(({ Icon, ...item }) => (
        <DashboardMetricCard
          key={item.title}
          {...item}
          icon={<Icon aria-hidden className="size-5" />}
          loading={loading}
          failed={failed || m === null}
          retry={retry}
        />
      ))}
    </div>
  );
}
