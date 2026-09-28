import { FolderOpen, Users, UserRoundSearch, Video } from 'lucide-react';
import { DashboardMetricCard } from '../dashboard-metric-card';
import type { ManagerDashboardDto } from './manager-dashboard.types';
export function ManagerMetrics({
  data,
  loading,
  failed,
  retry,
}: {
  data?: ManagerDashboardDto;
  loading: boolean;
  failed: boolean;
  retry: () => void;
}) {
  const m = data?.metrics,
    team = data?.teamSummary;
  const items = [
    {
      title: 'Open Cases',
      value: m?.openCases,
      detail: `${m?.attentionCases ?? ''} need attention`,
      Icon: FolderOpen,
    },
    {
      title: 'Live Sessions',
      value: m?.liveSessions,
      detail: `${m?.scheduledSessions ?? ''} upcoming consultations`,
      Icon: Video,
    },
    {
      title: 'Unassigned Cases',
      value: m?.unassignedCases,
      detail: m?.unassignedCases ? 'Needs assignment' : 'All current cases assigned',
      Icon: UserRoundSearch,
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
      <DashboardMetricCard
        title="Team Members"
        value={team?.total}
        detail={`${team?.experts ?? ''} experts / ${team?.operators ?? ''} operators / ${team?.managers ?? ''} managers`}
        icon={<Users aria-hidden className="size-5" />}
        loading={loading}
        failed={failed || team === null}
        retry={retry}
      />
    </div>
  );
}
