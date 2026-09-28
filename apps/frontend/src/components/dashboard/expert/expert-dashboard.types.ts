import type { HubItem } from '@/features/live-collaboration/types/hub.types';
export const expertTabs = [
  ['all', 'All'],
  ['new', 'New'],
  ['progress', 'In Progress'],
  ['review', 'Review'],
  ['completed', 'Completed'],
] as const;
export type ExpertTab = (typeof expertTabs)[number][0];
export interface ExpertCase {
  id: string;
  reference: string | null;
  examination: string;
  patientReference: string | null;
  workspaceName: string;
  priority: string;
  status: string;
  assignmentStatus: string;
  assignedAt: string;
}
export type IncomingRequest = HubItem & {
  expiresAt: string;
  message: string;
  clinicalQuestion: string | null;
};
export interface ExpertDashboardDto {
  generatedAt: string;
  timezone: string;
  presence: { status: string; lastSeenAt: string; currentLiveSessionId: string | null } | null;
  metrics: {
    assignedCases: number;
    newAssignedCases: number;
    liveRequests: number;
    todaysSessions: number;
    awaitingReview: number;
    nextSessionAt: string | null;
  } | null;
  incomingRequests: IncomingRequest[] | null;
  todaysSchedule: HubItem[] | null;
  pendingReviews: ExpertCase[] | null;
  assignedCases: {
    items: ExpertCase[];
    total: number;
    page: number;
    pageSize: number;
    counts: Record<ExpertTab, number>;
  } | null;
  recentCollaborations: HubItem[] | null;
}
export interface ExpertSectionProps {
  workspaceId: string;
  data?: ExpertDashboardDto;
  loading: boolean;
  failed: boolean;
  retry: () => void;
}
export const expertTime = (value: string) =>
  new Date(value).toLocaleTimeString('en-GB', {
    timeZone: 'Africa/Lagos',
    hour: '2-digit',
    minute: '2-digit',
  });
