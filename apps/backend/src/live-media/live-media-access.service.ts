import {
  Injectable,
  ForbiddenException,
  ConflictException,
} from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { ClinicalCaseAccessService } from '../auth/clinical-case-access.service';
@Injectable()
export class LiveMediaAccessService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly cases: ClinicalCaseAccessService,
  ) {}
  async authorize(
    workspaceId: string,
    sessionId: string,
    userId: string,
    joined = true,
    allowEnded = false,
  ) {
    const participant = await this.prisma.liveParticipant.findFirst({
      where: {
        liveSessionId: sessionId,
        member: { userId },
        liveSession: { clinicalCase: { workspaceId } },
      },
      include: {
        liveSession: { include: { clinicalCase: true } },
        member: {
          select: { user: { select: { firstName: true, lastName: true } } },
        },
      },
    });
    if (!participant)
      throw new ForbiddenException('You are not invited to this live session.');
    await this.cases.assert(
      workspaceId,
      userId,
      'clinicalCase:read',
      participant.liveSession.clinicalCaseId,
      true,
    );
    if (
      !allowEnded &&
      (participant.liveSession.status === 'ENDED' ||
        ['COMPLETED', 'CANCELLED'].includes(
          participant.liveSession.clinicalCase.status,
        ))
    )
      throw new ConflictException('This session or clinical case has ended.');
    if (joined && (!participant.joinedAt || participant.leftAt))
      throw new ForbiddenException('Join the session before connecting media.');
    return participant;
  }
  async event(
    workspaceId: string,
    sessionId: string,
    userId: string,
    event: string,
    sources?: string[],
  ) {
    await this.prisma.auditLog.create({
      data: {
        action: 'LIVE_SESSION_EVENT',
        userId,
        metadata: {
          workspaceId,
          sessionId,
          event,
          ...(sources ? { sources } : {}),
        },
      },
    });
  }
}
