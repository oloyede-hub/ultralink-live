import { IsIn, IsInt, IsOptional, Max, Min } from 'class-validator';
import { Type } from 'class-transformer';
import type {
  scheduledItem,
  sessionItem,
} from '../collaboration-hub/collaboration-hub.present';
import type { expertView } from '../live-expert/live-expert.present';
export const operatorTabs = [
  'all',
  'progress',
  'awaiting',
  'scheduled',
  'completed',
] as const;
export type OperatorTab = (typeof operatorTabs)[number];
export class OperatorDashboardQuery {
  @IsOptional() @IsIn(operatorTabs) tab: OperatorTab = 'all';
  @IsOptional() @Type(() => Number) @IsInt() @Min(1) @Max(10000) page = 1;
}
export interface OperatorCase {
  id: string;
  reference: string | null;
  examination: string;
  modality: string;
  patientReference: string | null;
  clinicalQuestion: string | null;
  priority: string;
  status: string;
  updatedAt: Date;
  awaitingExpert: boolean;
  scheduledAt: Date | null;
}
export interface OperatorDashboardDto {
  generatedAt: Date;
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
    items: OperatorCase[];
    total: number;
    page: number;
    pageSize: number;
    counts: Record<OperatorTab, number>;
  } | null;
  upcomingCollaborations:
    | (ReturnType<typeof scheduledItem> | ReturnType<typeof sessionItem>)[]
    | null;
  availableExperts: ReturnType<typeof expertView>[] | null;
}
