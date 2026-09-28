import { caseSelect, caseView } from './dashboard-case.present';
import { dashboardDay } from './dashboard-date';
export { dashboardDay } from './dashboard-date';
import { Injectable, Logger } from '@nestjs/common';
import { Prisma } from '../generated/prisma/client';
import { PrismaService } from '../prisma/prisma.service';
import { OwnerDashboardDto } from './owner-dashboard.dto';

const personSelect = { firstName: true, lastName: true } as const;
const memberSelect = { user: { select: personSelect } } as const;
const name = (user: { firstName: string; lastName: string }) =>
  `${user.firstName} ${user.lastName}`.trim();

export function dashboardFilters(workspaceId: string, now: Date) {
  const open: Prisma.ClinicalCaseWhereInput = {
    workspaceId,
    closedAt: null,
    status: { notIn: ['COMPLETED', 'CANCELLED'] },
  };
  const pending: Prisma.ClinicalCaseWhereInput = {
    OR: [
      {
        assignments: {
          some: { status: 'PENDING', member: { role: 'EXPERT', workspaceId } },
        },
      },
      { liveRequests: { some: { status: 'PENDING', expiresAt: { gt: now } } } },
      {
        collaborations: { some: { status: 'PENDING', startsAt: { gt: now } } },
      },
    ],
  };
  const unassigned: Prisma.ClinicalCaseWhereInput = {
    assignments: {
      none: {
        status: { in: ['ACCEPTED', 'COMPLETED'] },
        member: { role: 'EXPERT', workspaceId },
      },
    },
    liveRequests: { none: { status: 'ACCEPTED' } },
    collaborations: { none: { status: 'ACCEPTED' } },
  };
  const awaiting: Prisma.ClinicalCaseWhereInput = {
    ...open,
    AND: [{ status: { not: 'LIVE' } }, { OR: [pending, unassigned] }],
  };
  return {
    open,
    awaiting,
    attention: {
      ...open,
      OR: [awaiting, { status: 'REPORTING' }],
    } satisfies Prisma.ClinicalCaseWhereInput,
  };
}

@Injectable()
export class OwnerDashboardService {
  private readonly logger = new Logger(OwnerDashboardService.name);
  constructor(private readonly prisma: PrismaService) {}

  private async section<T>(
    label: string,
    load: () => Promise<T>,
  ): Promise<T | null> {
    try {
      return await load();
    } catch {
      this.logger.error(`Owner dashboard ${label} could not be loaded`);
      return null;
    }
  }

  async summary(
    workspaceId: string,
    scope: Prisma.ClinicalCaseWhereInput = { workspaceId },
  ): Promise<OwnerDashboardDto> {
    const now = new Date();
    const { start, end } = dashboardDay(now);
    const filters = dashboardFilters(workspaceId, now);
    const open = { AND: [scope, filters.open] };
    const awaiting = { AND: [scope, filters.awaiting] };
    const attention = { AND: [scope, filters.attention] };
    const clinicalCase = { AND: [scope, { workspaceId }] };
    const liveWhere = { clinicalCase, status: 'ACTIVE' as const };
    const scheduledWhere: Prisma.ScheduledCollaborationWhereInput = {
      clinicalCase: open,
      endsAt: { gt: now },
      liveSession: null,
      OR: [
        { status: 'ACCEPTED' },
        { status: 'PENDING', startsAt: { gt: now } },
      ],
    };
    // Today's workload is cases created today or with a collaboration overlapping today.
    const today: Prisma.ClinicalCaseWhereInput = {
      AND: [scope],
      workspaceId,
      OR: [
        { createdAt: { gte: start, lt: end } },
        {
          collaborations: {
            some: {
              status: { in: ['PENDING', 'ACCEPTED'] },
              startsAt: { lt: end },
              endsAt: { gt: start },
            },
          },
        },
      ],
    };
    const [
      metrics,
      activeCollaborations,
      attentionCases,
      todaysSchedule,
      recentCases,
      teamSummary,
    ] = await Promise.all([
      this.section('metrics', async () => {
        const [
          openCases,
          highPriorityCases,
          liveSessions,
          scheduledSessions,
          awaitingExpert,
          todaysCases,
          todaysCompletedCases,
        ] = await this.prisma.$transaction([
          this.prisma.clinicalCase.count({ where: open }),
          this.prisma.clinicalCase.count({
            where: { ...open, priority: { in: ['HIGH', 'EMERGENCY'] } },
          }),
          this.prisma.liveSession.count({ where: liveWhere }),
          this.prisma.scheduledCollaboration.count({ where: scheduledWhere }),
          this.prisma.clinicalCase.count({ where: awaiting }),
          this.prisma.clinicalCase.count({ where: today }),
          this.prisma.clinicalCase.count({
            where: { ...today, status: 'COMPLETED' },
          }),
        ]);
        return {
          openCases,
          highPriorityCases,
          liveSessions,
          scheduledSessions,
          awaitingExpert,
          todaysCases,
          todaysCompletedCases,
        };
      }),
      this.section('active collaborations', async () => {
        const rows = await this.prisma.liveSession.findMany({
          where: liveWhere,
          take: 3,
          orderBy: { startedAt: 'desc' },
          select: {
            id: true,
            startedAt: true,
            clinicalCase: { select: caseSelect },
            participants: {
              where: { leftAt: null },
              select: { role: true, member: { select: memberSelect } },
            },
          },
        });
        return rows.map((row) => ({
          ...caseView(row.clinicalCase),
          sessionId: row.id,
          startedAt: row.startedAt?.toISOString() ?? null,
          operator:
            row.participants
              .filter((p) => p.role === 'OPERATOR')
              .map((p) => name(p.member.user))
              .join(', ') || null,
          expert:
            row.participants
              .filter((p) => p.role === 'EXPERT')
              .map((p) => name(p.member.user))
              .join(', ') || null,
        }));
      }),
      this.section('attention cases', async () => {
        const rows = await this.prisma.clinicalCase.findMany({
          where: attention,
          take: 4,
          orderBy: [{ priority: 'desc' }, { updatedAt: 'asc' }],
          select: {
            ...caseSelect,
            liveRequests: {
              orderBy: { createdAt: 'desc' },
              take: 1,
              select: { status: true },
            },
            collaborations: {
              orderBy: { createdAt: 'desc' },
              take: 1,
              select: { status: true },
            },
          },
        });
        return rows.map((row) => ({
          ...caseView(row),
          since: row.updatedAt.toISOString(),
          reason:
            row.status === 'REPORTING'
              ? 'Review pending'
              : row.liveRequests[0]?.status === 'DECLINED' ||
                  row.collaborations[0]?.status === 'DECLINED' ||
                  row.assignments[0]?.status === 'DECLINED'
                ? 'Expert declined'
                : 'Waiting for expert',
        }));
      }),
      this.section('schedule', async () => {
        const rows = await this.prisma.scheduledCollaboration.findMany({
          where: {
            clinicalCase,
            startsAt: { lt: end },
            endsAt: { gt: start },
            status: { in: ['PENDING', 'ACCEPTED'] },
          },
          take: 5,
          orderBy: { startsAt: 'asc' },
          select: {
            id: true,
            startsAt: true,
            status: true,
            clinicalCase: { select: caseSelect },
            requester: { select: memberSelect },
            expert: { select: memberSelect },
            liveSession: { select: { status: true } },
          },
        });
        return rows.map((row) => ({
          ...caseView(row.clinicalCase),
          collaborationId: row.id,
          startsAt: row.startsAt.toISOString(),
          operator: name(row.requester.user),
          expert: name(row.expert.user),
          scheduleStatus:
            row.liveSession?.status === 'ACTIVE'
              ? 'Live'
              : row.liveSession?.status === 'ENDED'
                ? 'Completed'
                : row.status === 'PENDING'
                  ? row.startsAt <= now
                    ? 'Expired'
                    : 'Pending confirmation'
                  : 'Confirmed',
        }));
      }),
      this.section('recent cases', async () =>
        (
          await this.prisma.clinicalCase.findMany({
            where: clinicalCase,
            take: 5,
            orderBy: { createdAt: 'desc' },
            select: caseSelect,
          })
        ).map(caseView),
      ),
      this.section('team', async () => {
        const groups = await this.prisma.workspaceMember.groupBy({
          by: ['role'],
          where: { workspaceId },
          _count: { _all: true },
        });
        const count = (role: string) =>
          groups.find((g) => g.role === role)?._count._all ?? 0;
        return {
          experts: count('EXPERT'),
          operators: count('OPERATOR'),
          managers: count('MANAGER'),
          total: groups.reduce((sum, g) => sum + g._count._all, 0),
        };
      }),
    ]);
    return {
      generatedAt: now.toISOString(),
      timezone: 'Africa/Lagos',
      metrics,
      activeCollaborations,
      attentionCases,
      todaysSchedule,
      recentCases,
      teamSummary,
    };
  }
}
