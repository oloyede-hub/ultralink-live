import {
  ConflictException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { randomUUID } from 'node:crypto';
import { PrismaService } from '../prisma/prisma.service';
import { Prisma } from '../generated/prisma/client';
import { RealtimeService } from '../realtime/realtime.service';
import { expertView, memberInclude } from '../live-expert/live-expert.present';
import { ScheduleCollaborationDto } from './collaboration.dto';
import {
  collaborationInclude,
  collaborationView,
  CollaborationRecord,
  daySlots,
  validateStart,
  DURATION_MS,
  calendarFile,
} from './collaboration.present';

@Injectable()
export class CollaborationService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly realtime: RealtimeService,
  ) {}

  private async caseRecord(workspaceId: string, caseId: string) {
    const record = await this.prisma.clinicalCase.findFirst({
      where: { id: caseId, workspaceId },
    });
    if (!record) throw new NotFoundException('Case not found.');
    return record;
  }
  async experts(workspaceId: string, caseId: string, userId: string) {
    await this.caseRecord(workspaceId, caseId);
    const experts = await this.prisma.workspaceMember.findMany({
      where: {
        role: 'EXPERT',
        userId: { not: userId },
        user: { deletedAt: null },
        OR: [
          {
            presence: {
              is: {
                status: { in: ['ONLINE', 'BUSY'] },
                lastSeenAt: { gt: new Date(Date.now() - 90_000) },
              },
            },
          },
          {
            clinicalCaseAssignments: {
              some: {
                clinicalCaseId: caseId,
                status: { in: ['PENDING', 'ACCEPTED'] },
              },
            },
          },
        ],
      },
      include: {
        ...memberInclude,
        clinicalCaseAssignments: {
          where: {
            clinicalCaseId: caseId,
            status: { in: ['PENDING', 'ACCEPTED'] },
          },
        },
      },
      orderBy: { joinedAt: 'asc' },
    });
    // Prefer an assigned membership, then a membership in the case workspace.
    experts.sort(
      (a, b) =>
        Number(b.clinicalCaseAssignments.length > 0) -
          Number(a.clinicalCaseAssignments.length > 0) ||
        Number(b.workspaceId === workspaceId) -
          Number(a.workspaceId === workspaceId),
    );
    const profiles = new Map<
      string,
      ReturnType<typeof expertView> & { assigned: boolean }
    >();
    for (const expert of experts) {
      const profile = expertView(expert),
        existing = profiles.get(expert.userId);
      if (existing) existing.online ||= profile.online;
      else
        profiles.set(expert.userId, {
          ...profile,
          assigned: expert.clinicalCaseAssignments.length > 0,
        });
    }
    return [...profiles.values()].sort(
      (a, b) =>
        Number(b.online) - Number(a.online) || a.name.localeCompare(b.name),
    );
  }
  private async expert(id: string, userId: string) {
    const expert = await this.prisma.workspaceMember.findFirst({
      where: {
        id,
        role: 'EXPERT',
        userId: { not: userId },
        user: { deletedAt: null },
      },
    });
    if (!expert)
      throw new NotFoundException('This expert is no longer available.');
    return expert;
  }
  private async lockUsers(tx: Prisma.TransactionClient, ids: string[]) {
    // A shared user lock also prevents overlapping bookings across workspaces.
    for (const id of [...new Set(ids)].sort())
      await tx.user.update({ where: { id }, data: { updatedAt: new Date() } });
  }
  private overlap(
    userIds: string[],
    startsAt: Date,
    endsAt: Date,
  ): Prisma.ScheduledCollaborationWhereInput {
    return {
      status: { in: ['PENDING', 'ACCEPTED'] },
      startsAt: { lt: endsAt },
      endsAt: { gt: startsAt },
      OR: [
        { expert: { userId: { in: userIds } } },
        { requester: { userId: { in: userIds } } },
      ],
    };
  }
  async slots(
    workspaceId: string,
    caseId: string,
    userId: string,
    expertId: string,
    date: string,
  ) {
    await this.caseRecord(workspaceId, caseId);
    const expert = await this.expert(expertId, userId);
    const slots = daySlots(date);
    const bookings = await this.prisma.scheduledCollaboration.findMany({
      where: this.overlap(
        [userId, expert.userId],
        slots[0],
        new Date(slots.at(-1)!.getTime() + DURATION_MS),
      ),
      select: { startsAt: true, endsAt: true },
    });
    return slots.map((startsAt) => ({
      startsAt,
      available:
        startsAt.getTime() > Date.now() &&
        startsAt.getTime() <= Date.now() + 90 * 86400_000 &&
        !bookings.some(
          (booking) =>
            booking.startsAt.getTime() < startsAt.getTime() + DURATION_MS &&
            booking.endsAt > startsAt,
        ),
    }));
  }
  private async record(workspaceId: string, id: string, userId: string) {
    const record = await this.prisma.scheduledCollaboration.findFirst({
      where: { id, clinicalCase: { workspaceId } },
      include: collaborationInclude,
    });
    if (!record) throw new NotFoundException('Collaboration not found.');
    if (![record.requester.userId, record.expert.userId].includes(userId))
      throw new ForbiddenException('This request belongs to another member.');
    if (
      record.status === 'PENDING' &&
      record.startsAt.getTime() <= Date.now()
    ) {
      await this.prisma.scheduledCollaboration.updateMany({
        where: { id, status: 'PENDING', startsAt: { lte: new Date() } },
        data: { status: 'EXPIRED', respondedAt: new Date() },
      });
      return this.prisma.scheduledCollaboration.findUniqueOrThrow({
        where: { id },
        include: collaborationInclude,
      });
    }
    return record;
  }
  async get(workspaceId: string, id: string, userId: string) {
    return collaborationView(await this.record(workspaceId, id, userId));
  }
  async list(workspaceId: string, userId: string, caseId?: string) {
    const scope: Prisma.ScheduledCollaborationWhereInput = {
      clinicalCase: { workspaceId },
      ...(caseId ? { clinicalCaseId: caseId } : {}),
      OR: [{ requester: { userId } }, { expert: { userId } }],
    };
    await this.prisma.scheduledCollaboration.updateMany({
      where: { ...scope, status: 'PENDING', startsAt: { lte: new Date() } },
      data: { status: 'EXPIRED', respondedAt: new Date() },
    });
    return (
      await this.prisma.scheduledCollaboration.findMany({
        where: scope,
        include: collaborationInclude,
        orderBy: { startsAt: 'desc' },
        take: 100,
      })
    ).map(collaborationView);
  }
  private async notification(
    tx: Prisma.TransactionClient,
    record: CollaborationRecord,
    userId: string,
    title: string,
  ) {
    return tx.notification.create({
      data: {
        userId,
        type: 'LIVE_SESSION_INVITATION',
        title,
        body: 'Open your collaboration request to review the details.',
        data: {
          href:
            '/dashboard/cases/' +
            record.clinicalCaseId +
            '/schedule-collaboration?workspace=' +
            record.clinicalCase.workspaceId +
            '&request=' +
            record.id,
          workspaceId: record.clinicalCase.workspaceId,
          collaborationId: record.id,
        },
      },
    });
  }
  private publish(
    record: CollaborationRecord,
    notification?: { userId: string },
  ) {
    if (notification)
      this.realtime.emitToUser(
        notification.userId,
        'notification:new',
        notification,
      );
    for (const userId of [record.requester.userId, record.expert.userId])
      this.realtime.emitToUser(userId, 'collaboration:updated', {
        id: record.id,
      });
  }
  async create(
    workspaceId: string,
    caseId: string,
    userId: string,
    dto: ScheduleCollaborationDto,
  ) {
    const sender = await this.prisma.workspaceMember.findUnique({
      where: { workspaceId_userId: { workspaceId, userId } },
    });
    if (!sender)
      throw new ForbiddenException('Workspace membership is required.');
    const duplicate = await this.prisma.scheduledCollaboration.findUnique({
      where: { clientRequestId: dto.clientRequestId },
      include: collaborationInclude,
    });
    if (duplicate) {
      if (
        duplicate.requesterMemberId !== sender.id ||
        duplicate.clinicalCaseId !== caseId
      )
        throw new ConflictException('Request ID is already in use.');
      return this.get(workspaceId, duplicate.id, userId);
    }
    const startsAt = validateStart(dto.startsAt),
      endsAt = new Date(startsAt.getTime() + DURATION_MS);
    const expert = await this.expert(dto.expertId, userId);
    const result = await this.prisma.$transaction(async (tx) => {
      await this.lockUsers(tx, [userId, expert.userId]);
      const retry = await tx.scheduledCollaboration.findUnique({
        where: { clientRequestId: dto.clientRequestId },
        include: collaborationInclude,
      });
      if (retry) {
        if (
          retry.requesterMemberId !== sender.id ||
          retry.clinicalCaseId !== caseId
        )
          throw new ConflictException('Request ID is already in use.');
        return { record: retry, notification: undefined };
      }
      const open = await tx.clinicalCase.findFirst({
        where: {
          id: caseId,
          workspaceId,
          status: { notIn: ['COMPLETED', 'CANCELLED'] },
        },
      });
      if (!open)
        throw new ConflictException('This case is unavailable or closed.');
      validateStart(dto.startsAt);
      if (
        await tx.scheduledCollaboration.findFirst({
          where: this.overlap([userId, expert.userId], startsAt, endsAt),
        })
      )
        throw new ConflictException(
          'This time is no longer available. Choose another time.',
        );
      const record = await tx.scheduledCollaboration.create({
        data: {
          clientRequestId: dto.clientRequestId,
          clinicalCaseId: caseId,
          requesterMemberId: sender.id,
          expertMemberId: expert.id,
          startsAt,
          endsAt,
          message: dto.message?.trim() || '',
        },
        include: collaborationInclude,
      });
      return {
        record,
        notification: await this.notification(
          tx,
          record,
          expert.userId,
          'Scheduled collaboration request',
        ),
      };
    });
    this.publish(result.record, result.notification);
    return collaborationView(result.record);
  }
  async respond(
    workspaceId: string,
    id: string,
    userId: string,
    status: 'accepted' | 'declined',
  ) {
    const current = await this.record(workspaceId, id, userId);
    if (current.expert.userId !== userId)
      throw new ForbiddenException('Only the selected expert can respond.');
    if (current.status.toLowerCase() === status)
      return collaborationView(current);
    const result = await this.prisma.$transaction(async (tx) => {
      await this.lockUsers(tx, [current.requester.userId, userId]);
      if (status === 'accepted') {
        const open = await tx.clinicalCase.findFirst({
          where: {
            id: current.clinicalCaseId,
            status: { notIn: ['COMPLETED', 'CANCELLED'] },
          },
        });
        if (!open) throw new ConflictException('This case is closed.');
        if (
          await tx.scheduledCollaboration.findFirst({
            where: {
              ...this.overlap(
                [current.requester.userId, userId],
                current.startsAt,
                current.endsAt,
              ),
              id: { not: id },
            },
          })
        )
          throw new ConflictException('There is a conflicting booking.');
      }
      const changed = await tx.scheduledCollaboration.updateMany({
        where: { id, status: 'PENDING', startsAt: { gt: new Date() } },
        data: {
          status: status === 'accepted' ? 'ACCEPTED' : 'DECLINED',
          respondedAt: new Date(),
        },
      });
      if (!changed.count)
        throw new ConflictException(
          'This request has expired or has already been answered.',
        );
      if (status === 'accepted')
        await tx.clinicalCaseAssignment.upsert({
          where: {
            clinicalCaseId_memberId: {
              clinicalCaseId: current.clinicalCaseId,
              memberId: current.expertMemberId,
            },
          },
          create: {
            clinicalCaseId: current.clinicalCaseId,
            memberId: current.expertMemberId,
            assignedById: current.requester.userId,
            status: 'ACCEPTED',
          },
          update: { status: 'ACCEPTED' },
        });
      const record = await tx.scheduledCollaboration.findUniqueOrThrow({
        where: { id },
        include: collaborationInclude,
      });
      return {
        record,
        notification: await this.notification(
          tx,
          record,
          record.requester.userId,
          status === 'accepted'
            ? 'Collaboration confirmed'
            : 'Collaboration declined',
        ),
      };
    });
    this.publish(result.record, result.notification);
    return collaborationView(result.record);
  }
  async cancel(workspaceId: string, id: string, userId: string) {
    const current = await this.record(workspaceId, id, userId);
    if (current.requester.userId !== userId)
      throw new ForbiddenException('Only the requester can cancel.');
    if (current.status === 'CANCELLED') return collaborationView(current);
    const result = await this.prisma.$transaction(async (tx) => {
      const changed = await tx.scheduledCollaboration.updateMany({
        where: {
          id,
          status: { in: ['PENDING', 'ACCEPTED'] },
          liveSessionId: null,
          startsAt: { gt: new Date() },
        },
        data: { status: 'CANCELLED', respondedAt: new Date() },
      });
      if (!changed.count)
        throw new ConflictException('This request can no longer be cancelled.');
      const record = await tx.scheduledCollaboration.findUniqueOrThrow({
        where: { id },
        include: collaborationInclude,
      });
      return {
        record,
        notification: await this.notification(
          tx,
          record,
          record.expert.userId,
          'Collaboration cancelled',
        ),
      };
    });
    this.publish(result.record, result.notification);
    return collaborationView(result.record);
  }
  async calendar(workspaceId: string, id: string, userId: string) {
    const record = await this.record(workspaceId, id, userId);
    if (record.status !== 'ACCEPTED')
      throw new ConflictException(
        'Only confirmed collaborations can be added to your calendar.',
      );
    return calendarFile(record);
  }
  async join(workspaceId: string, id: string, userId: string) {
    const current = await this.record(workspaceId, id, userId);
    if (current.status !== 'ACCEPTED')
      throw new ConflictException('This collaboration is not confirmed.');
    if (current.liveSessionId) return { sessionId: current.liveSessionId };
    if (
      Date.now() < current.startsAt.getTime() - 10 * 60_000 ||
      Date.now() >= current.endsAt.getTime()
    )
      throw new ConflictException(
        'The room opens 10 minutes before the session and closes at its scheduled end.',
      );
    const record = await this.prisma.$transaction(async (tx) => {
      // Lock the request against cancellation and duplicate room creation.
      const locked = await tx.scheduledCollaboration.updateMany({
        where: { id, status: 'ACCEPTED' },
        data: { status: 'ACCEPTED' },
      });
      if (!locked.count)
        throw new ConflictException(
          'This collaboration is no longer confirmed.',
        );
      const latest = await tx.scheduledCollaboration.findUniqueOrThrow({
        where: { id },
      });
      if (latest.liveSessionId) return latest;
      const open = await tx.clinicalCase.updateMany({
        where: {
          id: current.clinicalCaseId,
          status: { notIn: ['COMPLETED', 'CANCELLED'] },
        },
        data: { updatedAt: new Date() },
      });
      if (!open.count) throw new ConflictException('This case is closed.');
      if (
        await tx.liveSession.findFirst({
          where: {
            clinicalCaseId: current.clinicalCaseId,
            status: { in: ['WAITING', 'ACTIVE'] },
          },
        })
      )
        throw new ConflictException('This case already has an open session.');
      const session = await tx.liveSession.create({
        data: {
          clinicalCaseId: current.clinicalCaseId,
          startedById: current.requester.userId,
          provider: 'TEXT',
          status: 'WAITING',
          roomId: randomUUID(),
          participants: {
            create: [
              { memberId: current.requesterMemberId, role: 'HOST' },
              { memberId: current.expertMemberId, role: 'EXPERT' },
            ],
          },
        },
      });
      return tx.scheduledCollaboration.update({
        where: { id },
        data: { liveSessionId: session.id },
      });
    });
    this.publish(current);
    return { sessionId: record.liveSessionId! };
  }
}
