import type { OwnerDashboardDto } from '../owner/owner-dashboard.types';
import type { WorklistCase } from '../dashboard-worklist';
export const managerTabs = [
  ['all', 'All'],
  ['unassigned', 'Unassigned'],
  ['progress', 'In Progress'],
  ['awaiting', 'Awaiting Expert'],
  ['completed', 'Completed'],
] as const;
export type ManagerTab = (typeof managerTabs)[number][0];
export interface ManagerDashboardDto extends Omit<OwnerDashboardDto, 'metrics' | 'recentCases'> {
  metrics: {
    openCases: number;
    attentionCases: number;
    liveSessions: number;
    scheduledSessions: number;
    unassignedCases: number;
  } | null;
  cases: {
    items: WorklistCase[];
    total: number;
    page: number;
    pageSize: number;
    counts: Record<ManagerTab, number>;
  } | null;
}
