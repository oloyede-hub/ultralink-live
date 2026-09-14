import {
  ConflictException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { RealtimeService } from '../realtime/realtime.service';
import { userSelect } from './live-expert.present';

@Injectable()
export class LiveRoomService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly realtime: RealtimeService,
  ) {}

  private async authorized(workspaceId: string, id: string, userId: string) {
    const session = await this.prisma.liveSession.findFirst({
      where: { id, clinicalCase: { workspaceId } },
      include: {
        clinicalCase: { select: { id: true, reference: true, title: true } },
        participants: {
          include: {
            member: {
              include: { user: { select: userSelect }, presence: true },
            },
          },
        },
      },
    });
    if (!session) throw new NotFoundException('Session not found.');
    if (
      !session.participants.some(
        (participant) => participant.member.userId === userId,
      )
    )
      throw new ForbiddenException(
        'You are not a participant in this session.',
      );
    return session;
  }

  async get(workspaceId: string, id: string, userId: string) {
    const session = await this.authorized(workspaceId, id, userId);
    return {
      id: session.id,
      caseId: session.clinicalCaseId,
      title: session.clinicalCase.title,
      reference: session.clinicalCase.reference || session.clinicalCase.id,
      status: session.status,
      startedAt: session.startedAt,
      endedAt: session.endedAt,
      participants: session.participants.map((participant) => ({
        id: participant.id,
        userId: participant.member.userId,
        role: participant.role,
        name: [
          participant.member.user.firstName,
          participant.member.user.lastName,
        ].join(' '),
        avatarUrl: participant.member.user.avatarUrl,
        joinedAt: participant.joinedAt,
        online: Boolean(
          participant.joinedAt &&
          !participant.leftAt &&
          participant.member.presence &&
          participant.member.presence.status !== 'OFFLINE' &&
          participant.member.presence.lastSeenAt.getTime() >
            Date.now() - 90_000,
        ),
      })),
    };
  }

  private publish(session: Awaited<ReturnType<LiveRoomService['authorized']>>) {
    session.participants.forEach((participant) =>
      this.realtime.emitToUser(
        participant.member.userId,
        'live-session:updated',
        { sessionId: session.id },
      ),
    );
  }

  async join(workspaceId: string, id: string, userId: string) {
    const session = await this.authorized(workspaceId, id, userId);
    const participant = session.participants.find(
      (entry) => entry.member.userId === userId,
    )!;
    await this.prisma.$transaction(async (tx) => {
      await tx.liveSession.updateMany({
        where: { id, status: 'WAITING' },
        data: { status: 'ACTIVE', startedAt: new Date() },
      });
      const opened = await tx.liveSession.updateMany({
        where: { id, status: 'ACTIVE' },
        data: { updatedAt: new Date() },
      });
      if (!opened.count) throw new ConflictException('This session has ended.');
      await tx.presence.upsert({
        where: { memberId: participant.memberId },
        create: { memberId: participant.memberId, status: 'ONLINE' },
        update: {},
      });
      const claimed = await tx.presence.updateMany({
        where: {
          memberId: participant.memberId,
          OR: [{ currentLiveSessionId: null }, { currentLiveSessionId: id }],
        },
        data: {
          currentLiveSessionId: id,
          status: 'BUSY',
          lastSeenAt: new Date(),
        },
      });
      if (!claimed.count)
        throw new ConflictException('You are already in another live session.');
      await tx.liveParticipant.update({
        where: { id: participant.id },
        data: { joinedAt: participant.joinedAt || new Date(), leftAt: null },
      });
      await tx.clinicalCase.update({
        where: { id: session.clinicalCaseId },
        data: { status: 'LIVE' },
      });
    });
    this.publish(session);
    return this.get(workspaceId, id, userId);
  }

  async end(workspaceId: string, id: string, userId: string) {
    const session = await this.authorized(workspaceId, id, userId);
    const participant = session.participants.find(
      (entry) => entry.member.userId === userId,
    )!;
    if (!['HOST', 'EXPERT'].includes(participant.role))
      throw new ForbiddenException(
        'Only the host or expert can end this session.',
      );
    await this.prisma.$transaction(async (tx) => {
      const ended = await tx.liveSession.updateMany({
        where: { id, status: { in: ['WAITING', 'ACTIVE'] } },
        data: { status: 'ENDED', endedAt: new Date(), endedById: userId },
      });
      if (!ended.count) return;
      await tx.liveParticipant.updateMany({
        where: { liveSessionId: id },
        data: { leftAt: new Date() },
      });
      await tx.presence.updateMany({
        where: { currentLiveSessionId: id },
        data: { currentLiveSessionId: null, status: 'ONLINE' },
      });
      await tx.clinicalCase.updateMany({
        where: { id: session.clinicalCaseId, status: 'LIVE' },
        data: { status: 'ASSIGNED' },
      });
    });
    this.publish(session);
    return this.get(workspaceId, id, userId);
  }

  async messages(workspaceId: string, id: string, userId: string) {
    await this.authorized(workspaceId, id, userId);
    const messages = await this.prisma.clinicalCaseMessage.findMany({
      where: { liveSessionId: id },
      include: { sender: { select: userSelect } },
      orderBy: { createdAt: 'desc' },
      take: 100,
    });
    return messages.reverse();
  }

  async send(workspaceId: string, id: string, userId: string, content: string) {
    const session = await this.authorized(workspaceId, id, userId);
    const participant = session.participants.find(
      (entry) => entry.member.userId === userId,
    )!;
    if (!participant.joinedAt || participant.leftAt)
      throw new ForbiddenException(
        'Join the session before sending a message.',
      );
    const message = await this.prisma.$transaction(async (tx) => {
      const active = await tx.liveSession.updateMany({
        where: { id, status: 'ACTIVE' },
        data: { updatedAt: new Date() },
      });
      if (!active.count) throw new ConflictException('This session has ended.');
      return tx.clinicalCaseMessage.create({
        data: {
          clinicalCaseId: session.clinicalCaseId,
          liveSessionId: id,
          senderId: userId,
          content,
        },
        include: { sender: { select: userSelect } },
      });
    });
    session.participants.forEach((entry) =>
      this.realtime.emitToUser(entry.member.userId, 'live-session:message', {
        sessionId: id,
        message,
      }),
    );
    return message;
  }
}
