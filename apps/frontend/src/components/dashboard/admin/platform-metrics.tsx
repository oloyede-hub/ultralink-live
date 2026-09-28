import { Building2, Users, Video, Files } from 'lucide-react';
import { DashboardMetricCard } from '../dashboard-metric-card';
import type { AdminDashboardDto } from './admin.types';
export function PlatformMetrics({
  data,
  loading,
  failed,
  retry,
}: {
  data?: AdminDashboardDto;
  loading: boolean;
  failed: boolean;
  retry: () => void;
}) {
  const m = data?.metrics;
  const cards = [
    {
      title: 'Total Workspaces',
      value: m?.totalWorkspaces,
      detail: `${m?.newWorkspaces ?? ''} created in selected period`,
      Icon: Building2,
    },
    {
      title: 'Total Users',
      value: m?.totalUsers,
      detail: `${m?.newUsers ?? ''} registered in selected period`,
      Icon: Users,
    },
    {
      title: 'Active Collaborations',
      value: m?.activeCollaborations,
      detail: `${m?.liveCollaborations ?? ''} live / ${m?.scheduledCollaborations ?? ''} scheduled`,
      Icon: Video,
    },
    {
      title: 'Total Clinical Cases',
      value: m?.totalCases,
      detail: `${m?.casesInPeriod ?? ''} created in selected period`,
      Icon: Files,
    },
  ];
  return (
    <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
      {cards.map(({ Icon, ...card }) => (
        <DashboardMetricCard
          key={card.title}
          {...card}
          icon={<Icon className="size-5" aria-hidden />}
          loading={loading}
          failed={failed || m === null}
          retry={retry}
        />
      ))}
    </div>
  );
}
