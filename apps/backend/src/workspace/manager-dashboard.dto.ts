import { IsIn, IsInt, IsOptional, Max, Min } from 'class-validator';
import { Type } from 'class-transformer';
import type { OwnerDashboardDto, DashboardCase } from './owner-dashboard.dto';
export const managerTabs = [
  'all',
  'unassigned',
  'progress',
  'awaiting',
  'completed',
] as const;
export type ManagerTab = (typeof managerTabs)[number];
export class ManagerDashboardQuery {
  @IsOptional() @IsIn(managerTabs) tab: ManagerTab = 'all';
  @IsOptional() @Type(() => Number) @IsInt() @Min(1) @Max(10000) page = 1;
}
export interface ManagerDashboardDto extends Omit<
  OwnerDashboardDto,
  'metrics' | 'recentCases'
> {
  metrics: {
    openCases: number;
    attentionCases: number;
    liveSessions: number;
    scheduledSessions: number;
    unassignedCases: number;
  } | null;
  cases: {
    items: (DashboardCase & { unassigned: boolean })[];
    total: number;
    page: number;
    pageSize: number;
    counts: Record<ManagerTab, number>;
  } | null;
}
