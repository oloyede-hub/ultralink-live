import { Injectable, Logger } from '@nestjs/common';
import { Prisma } from '../generated/prisma/client';
import { PrismaService } from '../prisma/prisma.service';
import { ClinicalCaseAccessService } from '../auth/clinical-case-access.service';
import {
  hubRequest,
  hubScheduled,
  hubSession,
  requestItem,
  scheduledItem,
  sessionItem,
} from '../collaboration-hub/collaboration-hub.present';
import { dashboardDay } from './dashboard-date';
import {
  ExpertDashboardQuery,
  ExpertDashboardDto,
  ExpertCase,
  ExpertTab,
} from './expert-dashboard.dto';

const assignmentSelect = {
  assignedAt: true,
  status: true,
  clinicalCase: {
    select: {
      id: true,
      reference: true,
      title: true,
      study: true,
      modality: true,
      patientReference: true,
      priority: true,
      status: true,
      workspace: { select: { name: true } },
    },
  },
} satisfies Prisma.ClinicalCaseAssignmentSelect;
function assignmentView(
  row: Prisma.ClinicalCaseAssignmentGetPayload<{
    select: typeof assignmentSelect;
  }>,
): ExpertCase {
  const c = row.clinicalCase;
  return {
    id: c.id,
    reference: c.reference,
    examination: c.study || c.title,
    patientReference: c.patientReference,
    workspaceName: c.workspace.name,
    priority: c.priority,
    status: c.status,
    assignmentStatus: row.status,
    assignedAt: row.assignedAt,
  };
}
export function expertAssignmentFilters(
  clinicalCase: Prisma.ClinicalCaseWhereInput,
  workspaceId: string,
  userId: string,
) {
  const base: Prisma.ClinicalCaseAssignmentWhereInput = {
    member: { workspaceId, userId },
    clinicalCase: { AND: [clinicalCase, { workspaceId }] },
    status: { in: ['PENDING', 'ACCEPTED', 'COMPLETED'] },
  };
  const open = {
    clinicalCase: { status: { notIn: ['COMPLETED', 'CANCELLED'] } },
  } satisfies Prisma.ClinicalCaseAssignmentWhereInput;
  return {
    all: base,
    new: { AND: [base, open, { status: 'PENDING' }] },
    progress: {
      AND: [
        base,
        {
          status: 'ACCEPTED',
          clinicalCase: { status: { in: ['OPEN', 'ASSIGNED', 'LIVE'] } },
        },
      ],
    },
    review: {
      AND: [
        base,
        { status: 'ACCEPTED', clinicalCase: { status: 'REPORTING' } },
      ],
    },
    completed: {
      AND: [
        base,
        {
          OR: [
            { status: 'COMPLETED' },
            { clinicalCase: { status: 'COMPLETED' } },
          ],
        },
      ],
    },
  } satisfies Record<ExpertTab, Prisma.ClinicalCaseAssignmentWhereInput>;
}

@Injectable()
export class ExpertDashboardService {
  private readonly logger = new Logger(ExpertDashboardService.name);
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
      this.logger.error('Expert dashboard ' + label + ' could not be loaded');
      return null;
    }
  }

  async summary(
    workspaceId: string,
    userId: string,
    query: ExpertDashboardQuery,
  ): Promise<ExpertDashboardDto> {
    // Authorization errors must never be converted into partial/empty success.
    const scope = await this.access.scope(
      workspaceId,
      userId,
      'clinicalCase:read',
    );
    const clinicalCase: Prisma.ClinicalCaseWhereInput = {
      AND: [scope, { workspaceId }],
    };
    const now = new Date(),
      { start, end } = dashboardDay(now);
    const assigned = expertAssignmentFilters(clinicalCase, workspaceId, userId);
    const reviews: Prisma.ClinicalCaseAssignmentWhereInput = {
      OR: [assigned.new, assigned.review],
    };
    const incoming: Prisma.LiveExpertRequestWhereInput = {
      clinicalCase: {
        AND: [clinicalCase, { status: { notIn: ['COMPLETED', 'CANCELLED'] } }],
      },
      expert: { workspaceId, userId },
      status: 'PENDING',
      expiresAt: { gt: now },
    };
    const scheduled: Prisma.ScheduledCollaborationWhereInput = {
      clinicalCase,
      expert: { workspaceId, userId },
      startsAt: { lt: end },
      endsAt: { gt: start },
      OR: [
        { status: 'ACCEPTED' },
        { status: 'PENDING', startsAt: { gt: now, lt: end } },
      ],
    };
    const live: Prisma.LiveSessionWhereInput = {
      clinicalCase,
      collaboration: null,
      participants: { some: { member: { workspaceId, userId } } },
      AND: [
        {
          OR: [
            { startedAt: { lt: end } },
            { startedAt: null, createdAt: { lt: end } },
          ],
        },
        {
          OR: [
            { endedAt: { gt: start } },
            { endedAt: null, status: { in: ['WAITING', 'ACTIVE'] } },
          ],
        },
      ],
    };
    const nextWhere: Prisma.ScheduledCollaborationWhereInput = {
      clinicalCase: {
        AND: [clinicalCase, { status: { notIn: ['COMPLETED', 'CANCELLED'] } }],
      },
      expert: { workspaceId, userId },
      status: 'ACCEPTED',
      startsAt: { gte: now, lt: end },
      liveSessionId: null,
    };
    const countsPromise = this.section('assignment counts', async () => {
      const values = await this.prisma.$transaction([
        this.prisma.clinicalCaseAssignment.count({ where: assigned.all }),
        this.prisma.clinicalCaseAssignment.count({ where: assigned.new }),
        this.prisma.clinicalCaseAssignment.count({ where: assigned.progress }),
        this.prisma.clinicalCaseAssignment.count({ where: assigned.review }),
        this.prisma.clinicalCaseAssignment.count({ where: assigned.completed }),
      ]);
      return {
        all: values[0],
        new: values[1],
        progress: values[2],
        review: values[3],
        completed: values[4],
      };
    });
    const [
      metrics,
      incomingRequests,
      todaysSchedule,
      pendingReviews,
      assignedCases,
      recentCollaborations,
      presence,
    ] = await Promise.all([
      this.section('metrics', async () => {
        const [counts, liveRequests, scheduledCount, liveCount, next] =
          await Promise.all([
            countsPromise,
            this.prisma.liveExpertRequest.count({ where: incoming }),
            this.prisma.scheduledCollaboration.count({ where: scheduled }),
            this.prisma.liveSession.count({ where: live }),
            this.prisma.scheduledCollaboration.findFirst({
              where: nextWhere,
              orderBy: { startsAt: 'asc' },
              select: { startsAt: true },
            }),
          ]);
        if (!counts) return null;
        return {
          assignedCases: counts.all,
          newAssignedCases: counts.new,
          liveRequests,
          todaysSessions: scheduledCount + liveCount,
          awaitingReview: counts.new + counts.review,
          nextSessionAt: next?.startsAt ?? null,
        };
      }),
      this.section('requests', async () => {
        const rows = await this.prisma.liveExpertRequest.findMany({
          where: incoming,
          take: 3,
          orderBy: [
            { clinicalCase: { priority: 'desc' } },
            { createdAt: 'asc' },
          ],
          include: {
            ...hubRequest,
            clinicalCase: {
              select: {
                ...hubRequest.clinicalCase.select,
                clinicalQuestion: true,
              },
            },
          },
        });
        return rows.map((r) => ({
          ...requestItem(r, userId),
          caseReference: r.clinicalCase.reference || 'Clinical case',
          expiresAt: r.expiresAt,
          message: r.message,
          clinicalQuestion: r.clinicalCase.clinicalQuestion,
        }));
      }),
      this.section('schedule', async () => {
        const [appointments, sessions] = await Promise.all([
          this.prisma.scheduledCollaboration.findMany({
            where: scheduled,
            take: 5,
            orderBy: { startsAt: 'asc' },
            include: hubScheduled,
          }),
          this.prisma.liveSession.findMany({
            where: live,
            take: 5,
            orderBy: { startedAt: 'asc' },
            include: hubSession,
          }),
        ]);
        return [
          ...appointments.map((r) => {
            const item = scheduledItem(r, userId);
            return {
              ...item,
              caseReference: r.clinicalCase.reference || 'Clinical case',
              status:
                r.liveSession?.status === 'ACTIVE'
                  ? ('ACTIVE' as const)
                  : r.liveSession?.status === 'ENDED'
                    ? ('ENDED' as const)
                    : item.status,
            };
          }),
          ...sessions.map((r) => ({
            ...sessionItem(r, userId),
            caseReference: r.clinicalCase.reference || 'Clinical case',
            startsAt: r.startedAt || r.createdAt,
          })),
        ]
          .sort(
            (a, b) =>
              (a.startsAt?.getTime() || 0) - (b.startsAt?.getTime() || 0),
          )
          .slice(0, 5);
      }),
      this.section('reviews', async () =>
        (
          await this.prisma.clinicalCaseAssignment.findMany({
            where: reviews,
            select: assignmentSelect,
            take: 4,
            orderBy: [
              { clinicalCase: { priority: 'desc' } },
              { assignedAt: 'asc' },
            ],
          })
        ).map(assignmentView),
      ),
      this.section('assigned cases', async () => {
        const counts = await countsPromise;
        if (!counts) return null;
        const page = query.page || 1,
          pageSize = 5,
          tab = query.tab || 'all';
        const rows = await this.prisma.clinicalCaseAssignment.findMany({
          where: assigned[tab],
          select: assignmentSelect,
          skip: (page - 1) * pageSize,
          take: pageSize,
          orderBy: [{ assignedAt: 'desc' }, { id: 'asc' }],
        });
        return {
          items: rows.map(assignmentView),
          total: counts[tab],
          page,
          pageSize,
          counts,
        };
      }),
      this.section('recent collaborations', async () =>
        (
          await this.prisma.liveSession.findMany({
            where: {
              clinicalCase,
              status: 'ENDED',
              participants: {
                some: {
                  member: { workspaceId, userId },
                  joinedAt: { not: null },
                },
              },
            },
            take: 3,
            orderBy: [{ endedAt: 'desc' }, { id: 'asc' }],
            include: hubSession,
          })
        ).map((r) => ({
          ...sessionItem(r, userId),
          caseReference: r.clinicalCase.reference || 'Clinical case',
          requesterName: r.participants
            .filter((p) => p.role === 'HOST' || p.role === 'OPERATOR')
            .map((p) =>
              [p.member.user.firstName, p.member.user.lastName].join(' '),
            )
            .join(', '),
        })),
      ),
      this.section('presence', async () => {
        const member = await this.prisma.workspaceMember.findUniqueOrThrow({
          where: { workspaceId_userId: { workspaceId, userId } },
          select: {
            presence: {
              select: {
                status: true,
                lastSeenAt: true,
                currentLiveSessionId: true,
              },
            },
          },
        });
        if (!member.presence) return null;
        return {
          ...member.presence,
          status:
            member.presence.lastSeenAt.getTime() > now.getTime() - 90_000
              ? member.presence.status
              : 'OFFLINE',
        };
      }),
    ]);
    return {
      generatedAt: now,
      timezone: 'Africa/Lagos',
      presence,
      metrics,
      incomingRequests,
      todaysSchedule,
      pendingReviews,
      assignedCases,
      recentCollaborations,
    };
  }
}
