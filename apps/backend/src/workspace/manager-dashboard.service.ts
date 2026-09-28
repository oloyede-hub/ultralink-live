import { Injectable, Logger } from '@nestjs/common';
import { Prisma } from '../generated/prisma/client';
import { PrismaService } from '../prisma/prisma.service';
import { ClinicalCaseAccessService } from '../auth/clinical-case-access.service';
import {
  OwnerDashboardService,
  dashboardFilters,
} from './owner-dashboard.service';
import { caseSelect, caseView } from './dashboard-case.present';
import {
  ManagerDashboardDto,
  ManagerDashboardQuery,
  ManagerTab,
} from './manager-dashboard.dto';
export function managerCaseFilters(
  scope: Prisma.ClinicalCaseWhereInput,
  workspaceId: string,
  now: Date,
) {
  const existing = dashboardFilters(workspaceId, now);
  const unassigned: Prisma.ClinicalCaseWhereInput = {
    AND: [
      scope,
      existing.open,
      {
        assignments: {
          none: {
            member: { role: 'EXPERT' },
            status: { in: ['PENDING', 'ACCEPTED', 'COMPLETED'] },
          },
        },
      },
    ],
  };
  return {
    all: scope,
    unassigned,
    progress: {
      AND: [
        scope,
        existing.open,
        { status: { in: ['ASSIGNED', 'LIVE', 'REPORTING'] } },
      ],
    },
    awaiting: { AND: [scope, existing.awaiting] },
    completed: { AND: [scope, { status: 'COMPLETED' }] },
  } satisfies Record<ManagerTab, Prisma.ClinicalCaseWhereInput>;
}
@Injectable()
export class ManagerDashboardService {
  private readonly logger = new Logger(ManagerDashboardService.name);
  constructor(
    private readonly prisma: PrismaService,
    private readonly access: ClinicalCaseAccessService,
    private readonly overview: OwnerDashboardService,
  ) {}
  private async section<T>(
    label: string,
    load: () => Promise<T>,
  ): Promise<T | null> {
    try {
      return await load();
    } catch {
      this.logger.error('Manager dashboard ' + label + ' could not be loaded');
      return null;
    }
  }
  async summary(
    workspaceId: string,
    userId: string,
    query: ManagerDashboardQuery,
  ): Promise<ManagerDashboardDto> {
    const access = await this.access.scope(
      workspaceId,
      userId,
      'clinicalCase:read',
    );
    const scope = { AND: [access, { workspaceId }] };
    const now = new Date(),
      filters = managerCaseFilters(scope, workspaceId, now);
    const countsPromise = this.section('counts', async () => {
      const values = await this.prisma.$transaction(
        Object.values(filters).map((where) =>
          this.prisma.clinicalCase.count({ where }),
        ),
      );
      return Object.fromEntries(
        Object.keys(filters).map((key, i) => [key, values[i]]),
      ) as Record<ManagerTab, number>;
    });
    const [overview, counts, attentionCases, cases] = await Promise.all([
      this.overview.summary(workspaceId, scope),
      countsPromise,
      this.section('attention count', () =>
        this.prisma.clinicalCase.count({
          where: { AND: [scope, dashboardFilters(workspaceId, now).attention] },
        }),
      ),
      this.section('worklist', async () => {
        const counts = await countsPromise;
        if (!counts) return null;
        const page = query.page || 1,
          pageSize = 5,
          tab = query.tab || 'all';
        const rows = await this.prisma.clinicalCase.findMany({
          where: filters[tab],
          select: caseSelect,
          take: pageSize,
          skip: (page - 1) * pageSize,
          orderBy: [{ createdAt: 'desc' }, { id: 'asc' }],
        });
        return {
          items: rows.map((row) => ({
            ...caseView(row),
            unassigned:
              !['COMPLETED', 'CANCELLED'].includes(row.status) &&
              !row.assignments.some(
                (a) => a.member.role === 'EXPERT' && a.status !== 'DECLINED',
              ),
          })),
          total: counts[tab],
          page,
          pageSize,
          counts,
        };
      }),
    ]);
    return {
      generatedAt: overview.generatedAt,
      timezone: overview.timezone,
      metrics:
        overview.metrics && counts && attentionCases !== null
          ? {
              openCases: overview.metrics.openCases,
              attentionCases,
              liveSessions: overview.metrics.liveSessions,
              scheduledSessions: overview.metrics.scheduledSessions,
              unassignedCases: counts.unassigned,
            }
          : null,
      attentionCases: overview.attentionCases,
      activeCollaborations: overview.activeCollaborations,
      teamSummary: overview.teamSummary,
      todaysSchedule: overview.todaysSchedule,
      cases,
    };
  }
}
