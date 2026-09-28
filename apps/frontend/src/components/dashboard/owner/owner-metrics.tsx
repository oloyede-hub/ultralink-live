import { CalendarDays, Clock3, FolderOpen, Video } from 'lucide-react';
import { DashboardMetricCard } from '../dashboard-metric-card';
import { StatusBadge } from '@/components/shared/StatusBadge/status-badge';
import type { OwnerDashboardDto } from './owner-dashboard.types';

export function OwnerMetrics({
  metrics,
  loading,
  failed,
  retry,
}: {
  metrics: OwnerDashboardDto['metrics'];
  loading: boolean;
  failed: boolean;
  retry: () => void;
}) {
  const cards = [
    {
      title: 'Open Cases',
      value: metrics?.openCases,
      detail: `${metrics?.highPriorityCases} high priority`,
      Icon: FolderOpen,
      help: 'Non-closed cases, excluding completed and cancelled cases.',
    },
    {
      title: 'Live Sessions',
      value: metrics?.liveSessions,
      detail: `${metrics?.scheduledSessions} upcoming collaborations`,
      Icon: Video,
      help: 'Active live sessions in this workspace.',
    },
    {
      title: 'Awaiting Expert',
      value: metrics?.awaitingExpert,
      detail: metrics?.awaitingExpert ? 'Needs attention' : 'No cases waiting',
      Icon: Clock3,
      help: 'Open, non-live cases without an accepted expert, or awaiting an expert response.',
    },
    {
      title: "Today's Cases",
      value: metrics?.todaysCases,
      detail: `${metrics?.todaysCompletedCases} completed`,
      Icon: CalendarDays,
      help: 'Cases created today or with a collaboration scheduled today, in WAT.',
    },
  ];
  return (
    <section aria-label="Clinical workload" className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
      {cards.map(({ title, value, detail, Icon, help }) => (
        <DashboardMetricCard
          key={title}
          title={title}
          value={value}
          detail={detail}
          icon={<Icon aria-hidden className="size-5" />}
          help={help}
          loading={loading}
          failed={failed}
          retry={retry}
          badge={
            title === 'Live Sessions' && Boolean(value) ? (
              <StatusBadge variant="success" size="sm">
                LIVE
              </StatusBadge>
            ) : undefined
          }
        />
      ))}
    </section>
  );
}
