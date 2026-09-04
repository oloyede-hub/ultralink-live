import { BadRequestException, Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { RealtimeService } from '../realtime/realtime.service';

@Injectable()
export class WorkspaceMessageService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly realtime: RealtimeService,
  ) {}

  async list(workspaceId: string, userId: string, participantId?: string) {
    const messages = await this.prisma.workspaceMessage.findMany({
      where: participantId
        ? {
            workspaceId,
            OR: [
              { senderId: userId, recipientId: participantId },
              { senderId: participantId, recipientId: userId },
            ],
          }
        : { workspaceId, recipientId: null },
      orderBy: { createdAt: 'desc' },
      take: 100,
      include: {
        sender: {
          select: {
            id: true,
            firstName: true,
            lastName: true,
            professionalTitle: true,
          },
        },
      },
    });

    return messages.reverse();
  }

  async create(
    workspaceId: string,
    senderId: string,
    content: string,
    recipientId?: string,
  ) {
    if (recipientId === senderId) {
      throw new BadRequestException(
        'You cannot send a direct message to yourself.',
      );
    }

    if (recipientId) {
      const recipient = await this.prisma.workspaceMember.findUnique({
        where: { workspaceId_userId: { workspaceId, userId: recipientId } },
      });
      if (!recipient)
        throw new BadRequestException(
          'Recipient is not a member of this workspace.',
        );
    }

    const message = await this.prisma.workspaceMessage.create({
      data: { workspaceId, senderId, recipientId, content: content.trim() },
      include: {
        sender: {
          select: {
            id: true,
            firstName: true,
            lastName: true,
            professionalTitle: true,
          },
        },
      },
    });

    this.realtime.emitToWorkspace(workspaceId, 'message:new', message);

    return message;
  }
}
