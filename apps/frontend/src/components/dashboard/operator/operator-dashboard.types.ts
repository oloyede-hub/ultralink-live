import type { HubItem } from '@/features/live-collaboration/types/hub.types';
import type { ExpertProfile } from '@/features/live-collaboration/types/live-expert.types';
import type { WorklistCase } from '../dashboard-worklist';
export const operatorTabs = [
  ['all', 'All'],
  ['progress', 'In Progress'],
  ['awaiting', 'Awaiting Expert'],
  ['scheduled', 'Scheduled'],
  ['completed', 'Completed'],
] as const;
export type OperatorTab = (typeof operatorTabs)[number][0];
export interface OperatorDashboardDto {
  generatedAt: string;
  timezone: string;
  metrics: {
    myCases: number;
    inProgressCases: number;
    todaysCases: number;
    completedToday: number;
    remainingToday: number;
    awaitingExpert: number;
    liveSessions: number;
    scheduledSessions: number;
  } | null;
  cases: {
    items: WorklistCase[];
    total: number;
    page: number;
    pageSize: number;
    counts: Record<OperatorTab, number>;
  } | null;
  upcomingCollaborations: HubItem[] | null;
  availableExperts: ExpertProfile[] | null;
}
export interface OperatorSectionProps {
  data?: OperatorDashboardDto;
  loading: boolean;
  failed: boolean;
  retry: () => void;
}
