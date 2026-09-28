import { CalendarDays, FileCheck2, FolderOpen, Video } from 'lucide-react';
import { DashboardMetricCard } from '../dashboard-metric-card';
import { StatusBadge } from '@/components/shared/StatusBadge/status-badge';
import type { ExpertSectionProps } from './expert-dashboard.types';
import { expertTime } from './expert-dashboard.types';

export function ExpertMetrics({ data, loading, failed, retry }: ExpertSectionProps) {
  const metrics = data?.metrics;
  const items = [
    {
      title: 'Assigned Cases',
      value: metrics?.assignedCases,
      detail: `${metrics?.newAssignedCases} new assignments`,
      Icon: FolderOpen,
      help: 'Your pending, accepted and completed assignments in this workspace.',
    },
    {
      title: 'Live Requests',
      value: metrics?.liveRequests,
      detail: metrics?.liveRequests ? 'Needs response' : 'No requests waiting',
      Icon: Video,
      help: 'Unexpired immediate requests addressed to you.',
    },
    {
      title: "Today's Sessions",
      value: metrics?.todaysSessions,
      detail: metrics?.nextSessionAt
        ? `Next at ${expertTime(metrics.nextSessionAt)} WAT`
        : 'No upcoming confirmed session today',
      Icon: CalendarDays,
      help: 'Scheduled and live collaborations involving you today, counted once.',
    },
    {
      title: 'Awaiting Review',
      value: metrics?.awaitingReview,
      detail: 'New assignments and reviews pending',
      Icon: FileCheck2,
      help: 'Pending assignments and accepted cases in the reporting stage.',
    },
  ];
  return (
    <section
      aria-label="Expert clinical workload"
      className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4"
    >
      {items.map(({ title, value, detail, Icon, help }) => (
        <DashboardMetricCard
          key={title}
          title={title}
          value={value}
          detail={detail}
          icon={<Icon aria-hidden className="size-5" />}
          help={help}
          loading={loading}
          failed={failed || metrics === null}
          retry={retry}
          attention={title === 'Live Requests' && Boolean(value)}
          badge={
            title === 'Live Requests' && Boolean(value) ? (
              <StatusBadge variant="danger" size="sm">
                LIVE
              </StatusBadge>
            ) : undefined
          }
        />
      ))}
    </section>
  );
}
