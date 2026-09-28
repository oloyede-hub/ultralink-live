import { IsIn, IsInt, IsOptional, Max, Min } from 'class-validator';
import { Type } from 'class-transformer';
import type {
  requestItem,
  scheduledItem,
  sessionItem,
} from '../collaboration-hub/collaboration-hub.present';

export const expertTabs = [
  'all',
  'new',
  'progress',
  'review',
  'completed',
] as const;
export type ExpertTab = (typeof expertTabs)[number];
export class ExpertDashboardQuery {
  @IsOptional()
  @IsIn(expertTabs)
  tab: ExpertTab = 'all';

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(10000)
  page = 1;
}
export interface ExpertCase {
  id: string;
  reference: string | null;
  examination: string;
  patientReference: string | null;
  workspaceName: string;
  priority: string;
  status: string;
  assignmentStatus: string;
  assignedAt: Date;
}
export interface ExpertDashboardDto {
  generatedAt: Date;
  timezone: string;
  presence: {
    status: string;
    lastSeenAt: Date;
    currentLiveSessionId: string | null;
  } | null;
  metrics: {
    assignedCases: number;
    newAssignedCases: number;
    liveRequests: number;
    todaysSessions: number;
    awaitingReview: number;
    nextSessionAt: Date | null;
  } | null;
  incomingRequests:
    | (ReturnType<typeof requestItem> & {
        expiresAt: Date;
        message: string;
        clinicalQuestion: string | null;
      })[]
    | null;
  todaysSchedule:
    | (
        | (Omit<ReturnType<typeof scheduledItem>, 'status'> & {
            status:
              ReturnType<typeof scheduledItem>['status'] | 'ACTIVE' | 'ENDED';
          })
        | ReturnType<typeof sessionItem>
      )[]
    | null;
  pendingReviews: ExpertCase[] | null;
  assignedCases: {
    items: ExpertCase[];
    total: number;
    page: number;
    pageSize: number;
    counts: Record<ExpertTab, number>;
  } | null;
  recentCollaborations: ReturnType<typeof sessionItem>[] | null;
}
