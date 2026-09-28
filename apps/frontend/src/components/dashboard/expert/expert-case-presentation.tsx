import { StatusBadge } from '@/components/shared/StatusBadge/status-badge';
import { ClinicalStatus } from '../dashboard-section';
import type { ExpertCase } from './expert-dashboard.types';

export { PriorityBadge } from '../priority-badge';
export function AssignmentStatus({ item }: { item: ExpertCase }) {
  if (['COMPLETED', 'CANCELLED'].includes(item.status))
    return <ClinicalStatus status={item.status} />;
  if (item.assignmentStatus === 'PENDING')
    return (
      <StatusBadge dot={false} size="sm" variant="warning">
        New assignment
      </StatusBadge>
    );
  if (item.assignmentStatus === 'COMPLETED')
    return (
      <StatusBadge dot={false} size="sm" variant="success">
        Assignment completed
      </StatusBadge>
    );
  return <ClinicalStatus status={item.status} />;
}
