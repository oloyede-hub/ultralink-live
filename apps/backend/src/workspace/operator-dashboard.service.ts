import { Injectable, Logger } from '@nestjs/common';
import { Prisma } from '../generated/prisma/client';
import { PrismaService } from '../prisma/prisma.service';
import { ClinicalCaseAccessService } from '../auth/clinical-case-access.service';
import {
  hubScheduled,
  hubSession,
  scheduledItem,
  sessionItem,
} from '../collaboration-hub/collaboration-hub.present';
import {
  availableExpertWhere,
  expertView,
  memberInclude,
} from '../live-expert/live-expert.present';
import { dashboardDay } from './dashboard-date';
import {
  OperatorDashboardDto,
  OperatorDashboardQuery,
  OperatorTab,
} from './operator-dashboard.dto';

export function operatorCaseFilters(
  scope: Prisma.ClinicalCaseWhereInput,
  now: Date,
) {
  const open: Prisma.ClinicalCaseWhereInput = {
    status: { notIn: ['COMPLETED', 'CANCELLED'] },
  };
  const awaiting: Prisma.ClinicalCaseWhereInput = {
    AND: [
      open,
      {
        OR: [
          {
            assignments: {
              some: { status: 'PENDING', member: { role: 'EXPERT' } },
            },
          },
          {
            liveRequests: {
              some: { status: 'PENDING', expiresAt: { gt: now } },
            },
          },
          {
            collaborations: {
              some: { status: 'PENDING', startsAt: { gt: now } },
            },
          },
        ],
      },
    ],
  };
  const scheduled: Prisma.ClinicalCaseWhereInput = {
    AND: [
      open,
      {
        collaborations: {
          some: {
            status: 'ACCEPTED',
            endsAt: { gt: now },
            liveSessionId: null,
          },
        },
      },
    ],
  };
  return {
    all: scope,
    progress: {
      AND: [scope, { status: { in: ['ASSIGNED', 'LIVE', 'REPORTING'] } }],
    },
    awaiting: { AND: [scope, awaiting] },
    scheduled: { AND: [scope, scheduled] },
    completed: { AND: [scope, { status: 'COMPLETED' }] },
  } satisfies Record<OperatorTab, Prisma.ClinicalCaseWhereInput>;
}
@Injectable()
export class OperatorDashboardService {
  private readonly logger = new Logger(OperatorDashboardService.name);
  constructor(
    private readonly prisma: PrismaService,
    private readonly access: ClinicalCaseAccessService,
  ) {}
  private async section<T>(
    label: string,
    load: () => Promise<T>,
  ): Promise<T | null> {
    try {
      return await load();
    } catch {
      this.logger.error('Operator dashboard ' + label + ' could not be loaded');
      return null;
    }
  }
  async summary(
    workspaceId: string,
    userId: string,
    query: OperatorDashboardQuery,
  ): Promise<OperatorDashboardDto> {
    const access = await this.access.scope(
      workspaceId,
      userId,
      'clinicalCase:read',
    );
    const scope: Prisma.ClinicalCaseWhereInput = {
      AND: [access, { workspaceId }],
    };
    const now = new Date(),
      { start, end } = dashboardDay(now);
    const filters = operatorCaseFilters(scope, now);
    const openCase: Prisma.ClinicalCaseWhereInput = {
      AND: [scope, { status: { notIn: ['COMPLETED', 'CANCELLED'] } }],
    };
    const live: Prisma.LiveSessionWhereInput = {
      clinicalCase: openCase,
      status: { in: ['WAITING', 'ACTIVE'] },
      participants: { some: { member: { workspaceId, userId } } },
    };
    // Sessions already created from appointments are counted in live only.
    const scheduled: Prisma.ScheduledCollaborationWhereInput = {
      clinicalCase: openCase,
      requester: { workspaceId, userId },
      liveSessionId: null,
      endsAt: { gt: now },
      OR: [
        { status: 'ACCEPTED' },
        { status: 'PENDING', startsAt: { gt: now } },
      ],
    };
    const countsPromise = this.section('case counts', async () => {
      const values = await this.prisma.$transaction(
        Object.values(filters).map((where) =>
          this.prisma.clinicalCase.count({ where }),
        ),
      );
      return Object.fromEntries(
        Object.keys(filters).map((key, index) => [key, values[index]]),
      ) as Record<OperatorTab, number>;
    });
    const [metrics, cases, upcomingCollaborations, availableExperts] =
      await Promise.all([
        this.section('metrics', async () => {
          const today: Prisma.ClinicalCaseWhereInput = {
            AND: [
              scope,
              {
                OR: [
                  { createdAt: { gte: start, lt: end } },
                  {
                    collaborations: {
                      some: {
                        requester: { workspaceId, userId },
                        status: { in: ['PENDING', 'ACCEPTED'] },
                        startsAt: { lt: end },
                        endsAt: { gt: start },
                      },
                    },
                  },
                  {
                    liveSessions: {
                      some: {
                        participants: {
                          some: { member: { workspaceId, userId } },
                        },
                        OR: [
                          { startedAt: { gte: start, lt: end } },
                          { status: { in: ['WAITING', 'ACTIVE'] } },
                        ],
                      },
                    },
                  },
                ],
              },
            ],
          };
          const [
            counts,
            todaysCases,
            completedToday,
            remainingToday,
            liveSessions,
            scheduledSessions,
          ] = await Promise.all([
            countsPromise,
            this.prisma.clinicalCase.count({ where: today }),
            this.prisma.clinicalCase.count({
              where: { AND: [today, { status: 'COMPLETED' }] },
            }),
            this.prisma.clinicalCase.count({
              where: {
                AND: [today, { status: { notIn: ['COMPLETED', 'CANCELLED'] } }],
              },
            }),
            this.prisma.liveSession.count({ where: live }),
            this.prisma.scheduledCollaboration.count({ where: scheduled }),
          ]);
          if (!counts) return null;
          return {
            myCases: counts.all,
            inProgressCases: counts.progress,
            awaitingExpert: counts.awaiting,
            todaysCases,
            completedToday,
            remainingToday,
            liveSessions,
            scheduledSessions,
          };
        }),
        this.section('cases', async () => {
          const counts = await countsPromise;
          if (!counts) return null;
          const tab = query.tab || 'all',
            page = query.page || 1,
            pageSize = 5;
          const rows = await this.prisma.clinicalCase.findMany({
            where: filters[tab],
            take: pageSize,
            skip: (page - 1) * pageSize,
            orderBy: [{ updatedAt: 'desc' }, { id: 'asc' }],
            select: {
              id: true,
              reference: true,
              title: true,
              study: true,
              modality: true,
              patientReference: true,
              clinicalQuestion: true,
              priority: true,
              status: true,
              updatedAt: true,
              assignments: {
                where: { status: 'PENDING', member: { role: 'EXPERT' } },
                take: 1,
                select: { id: true },
              },
              liveRequests: {
                where: { status: 'PENDING', expiresAt: { gt: now } },
                take: 1,
                select: { id: true },
              },
              _count: {
                select: {
                  collaborations: {
                    where: { status: 'PENDING', startsAt: { gt: now } },
                  },
                },
              },
              collaborations: {
                where: {
                  liveSessionId: null,
                  endsAt: { gt: now },
                  status: 'ACCEPTED',
                },
                take: 1,
                orderBy: { startsAt: 'asc' },
                select: { status: true, startsAt: true },
              },
            },
          });
          return {
            items: rows.map((c) => ({
              id: c.id,
              reference: c.reference,
              examination: c.study || c.title,
              modality: c.modality,
              patientReference: c.patientReference,
              clinicalQuestion: c.clinicalQuestion,
              priority: c.priority,
              status: c.status,
              updatedAt: c.updatedAt,
              awaitingExpert:
                !['COMPLETED', 'CANCELLED'].includes(c.status) &&
                Boolean(
                  c.assignments.length ||
                  c.liveRequests.length ||
                  c._count.collaborations,
                ),
              scheduledAt: !['COMPLETED', 'CANCELLED'].includes(c.status)
                ? (c.collaborations.find((s) => s.status === 'ACCEPTED')
                    ?.startsAt ?? null)
                : null,
            })),
            total: counts[tab],
            page,
            pageSize,
            counts,
          };
        }),
        this.section('collaborations', async () => {
          const [sessions, appointments] = await Promise.all([
            this.prisma.liveSession.findMany({
              where: live,
              take: 4,
              orderBy: { createdAt: 'desc' },
              include: hubSession,
            }),
            this.prisma.scheduledCollaboration.findMany({
              where: scheduled,
              take: 4,
              orderBy: { startsAt: 'asc' },
              include: hubScheduled,
            }),
          ]);
          return [
            ...sessions.map((r) => ({
              ...sessionItem(r, userId),
              caseReference: r.clinicalCase.reference || 'Clinical case',
            })),
            ...appointments.map((r) => ({
              ...scheduledItem(r, userId),
              caseReference: r.clinicalCase.reference || 'Clinical case',
            })),
          ].slice(0, 4);
        }),
        this.section('experts', async () =>
          (
            await this.prisma.workspaceMember.findMany({
              where: availableExpertWhere(workspaceId, userId, now),
              include: memberInclude,
              take: 3,
              orderBy: { joinedAt: 'asc' },
            })
          ).map(expertView),
        ),
      ]);
    return {
      generatedAt: now,
      timezone: 'Africa/Lagos',
      metrics,
      cases,
      upcomingCollaborations,
      availableExperts,
    };
  }
}
