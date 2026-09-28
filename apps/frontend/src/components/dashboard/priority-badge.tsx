import { StatusBadge } from '@/components/shared/StatusBadge/status-badge';
export function PriorityBadge({ priority }: { priority: string }) {
  return (
    <StatusBadge
      dot={false}
      size="sm"
      variant={['HIGH', 'EMERGENCY'].includes(priority) ? 'danger' : 'neutral'}
    >
      {priority === 'HIGH'
        ? 'High'
        : priority === 'EMERGENCY'
          ? 'Emergency'
          : priority === 'LOW'
            ? 'Low'
            : 'Routine'}
    </StatusBadge>
  );
}
