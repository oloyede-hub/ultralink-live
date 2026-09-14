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
import { CreateLiveRequestDto } from './live-expert.dto';
import {
  expertView,
  memberInclude,
  requestInclude,
  requestView,
} from './live-expert.present';

@Injectable()
export class LiveExpertService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly realtime: RealtimeService,
  ) {}

  private async member(workspaceId: string, userId: string) {
    const member = await this.prisma.workspaceMember.findUnique({
      where: { workspaceId_userId: { workspaceId, userId } },
    });
    if (!member)
      throw new ForbiddenException('Workspace membership is required.');
    return member;
  }

  async available(workspaceId: string, caseId: string, userId: string) {
    const clinicalCase = await this.prisma.clinicalCase.findFirst({
      where: { id: caseId, workspaceId },
    });
    if (!clinicalCase) throw new NotFoundException('Case not found.');
    const members = await this.prisma.workspaceMember.findMany({
      where: {
        workspaceId,
        role: 'EXPERT',
        userId: { not: userId },
        user: { deletedAt: null },
        presence: {
          is: {
            status: 'ONLINE',
            currentLiveSessionId: null,
            lastSeenAt: { gt: new Date(Date.now() - 90_000) },
          },
        },
      },
      include: memberInclude,
      orderBy: { joinedAt: 'asc' },
    });
    return members.map(expertView);
  }

  async get(workspaceId: string, id: string, userId: string) {
    await this.prisma.liveExpertRequest.updateMany({
      where: {
        id,
        clinicalCase: { workspaceId },
        OR: [{ requester: { userId } }, { expert: { userId } }],
        status: 'PENDING',
        expiresAt: { lte: new Date() },
      },
      data: { status: 'EXPIRED', respondedAt: new Date() },
    });
    const record = await this.prisma.liveExpertRequest.findFirst({
      where: { id, clinicalCase: { workspaceId } },
      include: requestInclude,
    });
    if (!record) throw new NotFoundException('Request not found.');
    if (![record.requester.userId, record.expert.userId].includes(userId))
      throw new ForbiddenException('This request belongs to another member.');
    return requestView(record);
  }

  async incoming(workspaceId: string, userId: string) {
    const expert = await this.member(workspaceId, userId);
    await this.prisma.liveExpertRequest.updateMany({
      where: {
        expertMemberId: expert.id,
        status: 'PENDING',
        expiresAt: { lte: new Date() },
      },
      data: { status: 'EXPIRED', respondedAt: new Date() },
    });
    const records = await this.prisma.liveExpertRequest.findMany({
      where: {
        expertMemberId: expert.id,
        OR: [
          { status: 'PENDING' },
          {
            status: 'ACCEPTED',
            liveSession: { is: { status: { in: ['WAITING', 'ACTIVE'] } } },
          },
        ],
      },
      include: requestInclude,
      orderBy: { createdAt: 'desc' },
      take: 50,
    });
    return records.map(requestView);
  }

  async create(
    workspaceId: string,
    caseId: string,
    userId: string,
    dto: CreateLiveRequestDto,
  ) {
    const sender = await this.member(workspaceId, userId);
    const duplicate = await this.prisma.liveExpertRequest.findUnique({
      where: { clientRequestId: dto.clientRequestId },
      include: requestInclude,
    });
    if (duplicate) {
      if (
        duplicate.requesterMemberId !== sender.id ||
        duplicate.clinicalCaseId !== caseId
      )
        throw new ConflictException('Request ID is already in use.');
      return requestView(duplicate);
    }
    try {
      const result = await this.prisma.$transaction(async (tx) => {
        await tx.clinicalCase.updateMany({
          where: { id: caseId, workspaceId },
          data: { updatedAt: new Date() },
        });
        const clinicalCase = await tx.clinicalCase.findFirst({
          where: { id: caseId, workspaceId },
        });
        if (!clinicalCase) throw new NotFoundException('Case not found.');
        if (['COMPLETED', 'CANCELLED'].includes(clinicalCase.status))
          throw new ConflictException('This case is closed.');
        if (
          await tx.liveSession.findFirst({
            where: {
              clinicalCaseId: caseId,
              status: { in: ['WAITING', 'ACTIVE'] },
            },
          })
        )
          throw new ConflictException(
            'This case already has an open live session.',
          );
        const expert = await tx.workspaceMember.findFirst({
          where: {
            id: dto.expertId,
            workspaceId,
            role: 'EXPERT',
            userId: { not: userId },
            user: { deletedAt: null },
            presence: {
              is: {
                status: 'ONLINE',
                currentLiveSessionId: null,
                lastSeenAt: { gt: new Date(Date.now() - 90_000) },
              },
            },
          },
        });
        if (!expert)
          throw new ConflictException(
            'This expert is no longer available. Choose another expert.',
          );
        await tx.liveExpertRequest.updateMany({
          where: {
            clinicalCaseId: caseId,
            status: 'PENDING',
            expiresAt: { lte: new Date() },
          },
          data: { status: 'EXPIRED', respondedAt: new Date() },
        });
        const record = await tx.liveExpertRequest.create({
          data: {
            clientRequestId: dto.clientRequestId,
            clinicalCaseId: caseId,
            requesterMemberId: sender.id,
            expertMemberId: expert.id,
            expertise: dto.expertise.trim(),
            requestType: dto.requestType,
            message: dto.message?.trim() || '',
            expiresAt: new Date(Date.now() + 5 * 60_000),
          },
          include: requestInclude,
        });
        const notification = await tx.notification.create({
          data: {
            userId: expert.userId,
            type: 'LIVE_SESSION_INVITATION',
            title: 'Live expert request',
            body:
              'You have a new live collaboration request for ' +
              clinicalCase.title,
            data: {
              href: '/dashboard/live-requests?workspace=' + workspaceId,
              workspaceId,
              requestId: record.id,
              caseId,
            },
          },
        });
        return { record, notification };
      });
      this.realtime.emitToUser(
        result.notification.userId,
        'notification:new',
        result.notification,
      );
      this.realtime.emitToUser(
        result.notification.userId,
        'live-request:updated',
        requestView(result.record),
      );
      return requestView(result.record);
    } catch (error) {
      if (
        error instanceof Prisma.PrismaClientKnownRequestError &&
        error.code === 'P2002'
      ) {
        const existing = await this.prisma.liveExpertRequest.findUnique({
          where: { clientRequestId: dto.clientRequestId },
          include: requestInclude,
        });
        if (
          existing?.requesterMemberId === sender.id &&
          existing.clinicalCaseId === caseId
        )
          return requestView(existing);
        throw new ConflictException(
          'This case already has a pending request. Cancel it or wait for a response.',
        );
      }
      throw error;
    }
  }

  async cancel(workspaceId: string, id: string, userId: string) {
    const record = await this.get(workspaceId, id, userId);
    if (record.requesterUserId !== userId)
      throw new ForbiddenException('Only the requester can cancel.');
    if (record.status === 'cancelled') return record;
    const result = await this.prisma.liveExpertRequest.updateMany({
      where: { id, status: 'PENDING' },
      data: { status: 'CANCELLED', respondedAt: new Date() },
    });
    if (!result.count)
      throw new ConflictException('The request has already been answered.');
    const updated = await this.get(workspaceId, id, userId);
    this.realtime.emitToUser(
      updated.expert.userId,
      'live-request:updated',
      updated,
    );
    this.realtime.emitToUser(userId, 'live-request:updated', updated);
    return updated;
  }

  async respond(
    workspaceId: string,
    id: string,
    userId: string,
    status: 'accepted' | 'declined',
  ) {
    const current = await this.get(workspaceId, id, userId);
    if (current.expert.userId !== userId)
      throw new ForbiddenException('Only the selected expert can respond.');
    if (current.status === status) return current;
    const result = await this.prisma.$transaction(async (tx) => {
      const openCase = await tx.clinicalCase.updateMany({
        where: {
          id: current.caseId,
          workspaceId,
          status: { notIn: ['COMPLETED', 'CANCELLED'] },
        },
        data: { updatedAt: new Date() },
      });
      if (status === 'accepted' && !openCase.count)
        throw new ConflictException('This case is closed.');
      const claimed = await tx.liveExpertRequest.updateMany({
        where: { id, status: 'PENDING', expiresAt: { gt: new Date() } },
        data: {
          status: status === 'accepted' ? 'ACCEPTED' : 'DECLINED',
          respondedAt: new Date(),
        },
      });
      if (!claimed.count)
        throw new ConflictException(
          'This request has expired or has already been answered.',
        );
      const record = await tx.liveExpertRequest.findUniqueOrThrow({
        where: { id },
        include: requestInclude,
      });
      let sessionId: string | undefined;
      if (status === 'accepted') {
        const expertClaim = await tx.presence.updateMany({
          where: {
            memberId: record.expertMemberId,
            status: 'ONLINE',
            currentLiveSessionId: null,
            lastSeenAt: { gt: new Date(Date.now() - 90_000) },
          },
          data: { status: 'BUSY' },
        });
        if (!expertClaim.count)
          throw new ConflictException(
            'You are unavailable or already in another session.',
          );
        const session = await tx.liveSession.create({
          data: {
            clinicalCaseId: record.clinicalCaseId,
            startedById: record.requester.userId,
            provider: 'TEXT',
            roomId: randomUUID(),
            status: 'WAITING',
            participants: {
              create: [
                { memberId: record.requesterMemberId, role: 'HOST' },
                { memberId: record.expertMemberId, role: 'EXPERT' },
              ],
            },
          },
        });
        sessionId = session.id;
        await tx.presence.update({
          where: { memberId: record.expertMemberId },
          data: { currentLiveSessionId: sessionId },
        });
        await tx.clinicalCaseAssignment.upsert({
          where: {
            clinicalCaseId_memberId: {
              clinicalCaseId: record.clinicalCaseId,
              memberId: record.expertMemberId,
            },
          },
          create: {
            clinicalCaseId: record.clinicalCaseId,
            memberId: record.expertMemberId,
            assignedById: record.requester.userId,
            status: 'ACCEPTED',
          },
          update: { status: 'ACCEPTED' },
        });
        await tx.clinicalCase.update({
          where: { id: record.clinicalCaseId },
          data: { status: 'ASSIGNED' },
        });
        await tx.liveExpertRequest.update({
          where: { id },
          data: { liveSessionId: sessionId },
        });
      }
      const notification = await tx.notification.create({
        data: {
          userId: record.requester.userId,
          type: 'LIVE_SESSION_INVITATION',
          title:
            status === 'accepted'
              ? 'Expert accepted your request'
              : 'Expert declined your request',
          body:
            record.expert.user.firstName +
            ' ' +
            record.expert.user.lastName +
            ' has ' +
            status +
            ' your request.',
          data: {
            href:
              '/dashboard/cases/' +
              record.clinicalCaseId +
              '/request-live-expert?request=' +
              id,
            workspaceId,
            requestId: id,
            sessionId: sessionId || null,
          },
        },
      });
      return notification;
    });
    const updated = await this.get(workspaceId, id, userId);
    this.realtime.emitToUser(result.userId, 'notification:new', result);
    this.realtime.emitToUser(result.userId, 'live-request:updated', updated);
    this.realtime.emitToUser(userId, 'live-request:updated', updated);
    return updated;
  }
}
