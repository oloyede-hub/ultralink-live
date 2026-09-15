import { Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { ClinicalCaseAccessService } from '../auth/clinical-case-access.service';
import { Prisma } from '../generated/prisma/client';
import { CollaborationHubQuery } from './collaboration-hub.dto';
import {
  hubSession,
  hubScheduled,
  hubRequest,
  sessionItem,
  scheduledItem,
  requestItem,
} from './collaboration-hub.present';
@Injectable()
export class CollaborationHubService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly access: ClinicalCaseAccessService,
  ) {}
  async list(
    workspaceId: string,
    userId: string,
    query: CollaborationHubQuery,
  ) {
    const clinicalCase = await this.access.scope(
      workspaceId,
      userId,
      'clinicalCase:read',
    );
    const member = await this.prisma.workspaceMember.findUniqueOrThrow({
      where: { workspaceId_userId: { workspaceId, userId } },
      include: { workspace: { select: { ownerId: true } }, presence: true },
    });
    const managing =
      member.workspace.ownerId === userId ||
      ['OWNER', 'MANAGER'].includes(member.role);
    const page = query.page || 1,
      pageSize = query.section === 'recent' ? 6 : 3;
    const skip = (page - 1) * pageSize;
    const now = new Date(),
      week = new Date(now.getTime() - 7 * 86400_000);
    if (query.section === 'active' || query.section === 'recent') {
      const where: Prisma.LiveSessionWhereInput = {
        clinicalCase,
        status:
          query.section === 'active' ? { in: ['WAITING', 'ACTIVE'] } : 'ENDED',
        ...(!managing
          ? { participants: { some: { member: { userId } } } }
          : {}),
      };
      const currentId =
        query.section === 'active'
          ? member.presence?.currentLiveSessionId
          : null;
      const pinned = currentId
        ? await this.prisma.liveSession.findFirst({
            where: { AND: [where, { id: currentId }] },
            include: hubSession,
          })
        : null;
      const [records, total] = await Promise.all([
        this.prisma.liveSession.findMany({
          where: pinned ? { AND: [where, { id: { not: pinned.id } }] } : where,
          include: hubSession,
          skip: pinned ? Math.max(0, skip - 1) : skip,
          take: pinned && page === 1 ? pageSize - 1 : pageSize,
          orderBy:
            query.section === 'active'
              ? [{ startedAt: 'desc' }, { id: 'asc' }]
              : [{ endedAt: 'desc' }, { id: 'asc' }],
        }),
        this.prisma.liveSession.count({ where }),
      ]);
      return {
        items: [...(pinned && page === 1 ? [pinned] : []), ...records].map(
          (r) => sessionItem(r, userId),
        ),
        total,
        page,
        pageSize,
      };
    }
    const participation = managing
      ? {}
      : { OR: [{ requester: { userId } }, { expert: { userId } }] };
    if (query.section === 'upcoming') {
      const where: Prisma.ScheduledCollaborationWhereInput = {
        AND: [
          { clinicalCase },
          participation,
          { status: 'ACCEPTED', endsAt: { gt: now }, liveSessionId: null },
        ],
      };
      const [records, total] = await Promise.all([
        this.prisma.scheduledCollaboration.findMany({
          where,
          include: hubScheduled,
          skip,
          take: pageSize,
          orderBy: [{ startsAt: 'asc' }, { id: 'asc' }],
        }),
        this.prisma.scheduledCollaboration.count({ where }),
      ]);
      return {
        items: records.map((r) => scheduledItem(r, userId)),
        total,
        page,
        pageSize,
      };
    }
    const liveWhere: Prisma.LiveExpertRequestWhereInput = {
      AND: [
        { clinicalCase },
        participation,
        {
          status: { not: 'ACCEPTED' },
          OR: [
            { status: 'PENDING', expiresAt: { gt: now } },
            { createdAt: { gte: week } },
          ],
        },
      ],
    };
    const scheduledWhere: Prisma.ScheduledCollaborationWhereInput = {
      AND: [
        { clinicalCase },
        participation,
        {
          status: { not: 'ACCEPTED' },
          OR: [
            { status: 'PENDING', startsAt: { gt: now } },
            { createdAt: { gte: week } },
          ],
        },
      ],
    };
    const [live, scheduled, liveCount, scheduledCount] = await Promise.all([
      this.prisma.liveExpertRequest.findMany({
        where: liveWhere,
        include: hubRequest,
        take: skip + pageSize,
        orderBy: [{ createdAt: 'desc' }, { id: 'asc' }],
      }),
      this.prisma.scheduledCollaboration.findMany({
        where: scheduledWhere,
        include: hubScheduled,
        take: skip + pageSize,
        orderBy: [{ createdAt: 'desc' }, { id: 'asc' }],
      }),
      this.prisma.liveExpertRequest.count({ where: liveWhere }),
      this.prisma.scheduledCollaboration.count({ where: scheduledWhere }),
    ]);
    const items = [
      ...live.map((r) => requestItem(r, userId)),
      ...scheduled.map((r) => scheduledItem(r, userId)),
    ].sort(
      (a, b) =>
        b.createdAt.getTime() - a.createdAt.getTime() ||
        a.id.localeCompare(b.id),
    );
    return {
      items: items.slice(skip, skip + pageSize),
      total: liveCount + scheduledCount,
      page,
      pageSize,
    };
  }
}
