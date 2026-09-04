import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  Injectable,
  Logger,
  NotFoundException,
} from '@nestjs/common';

import { PrismaService } from '../prisma/prisma.service';
import { InviteMemberDto } from './dto/invite-member.dto';
import { generateInviteCodes } from 'src/utils/generateCode';
import { NotificationType, WorkspaceRole } from 'src/generated/prisma/enums';
import { MailService } from 'src/mail/mail.service';
import { AcceptWorkspaceInvitationDto } from './dto/accept-invitation.dto';
import { NotificationService } from 'src/notifications/notification.service';

@Injectable()
export class InvitationService {
  private readonly logger = new Logger(InvitationService.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly mailService: MailService,
    private readonly notificationService: NotificationService,
  ) {}

  async createInvitation(
    workspaceId: string,
    inviterId: string,
    dto: InviteMemberDto,
  ) {
    const workspace = await this.prisma.workspace.findUnique({
      where: {
        id: workspaceId,
      },
    });

    if (!workspace) {
      throw new NotFoundException('Workspace not found.');
    }

    const inviterMembership = await this.prisma.workspaceMember.findFirst({
      where: {
        workspaceId,
        userId: inviterId,
      },
    });

    const isOwner =
      workspace.ownerId === inviterId ||
      inviterMembership?.role === WorkspaceRole.OWNER;
    const isManager = inviterMembership?.role === WorkspaceRole.MANAGER;

    if (!isOwner && !isManager) {
      throw new ForbiddenException('You are not allowed to invite members.');
    }

    const normalizedEmail = dto.email.trim().toLowerCase();

    const existingInvitation = await this.prisma.workspaceInvitation.findFirst({
      where: {
        workspaceId,
        email: normalizedEmail,
        acceptedAt: null,
      },
    });

    if (existingInvitation) {
      throw new ConflictException('An invitation has already been sent.');
    }

    const existingUser = await this.prisma.user.findUnique({
      where: {
        email: normalizedEmail,
      },
    });

    if (existingUser) {
      const member = await this.prisma.workspaceMember.findFirst({
        where: {
          workspaceId,
          userId: existingUser.id,
        },
      });

      if (member) {
        throw new ConflictException(
          'User is already a member of this workspace.',
        );
      }
    }

    const inviter = await this.prisma.user.findUnique({
      where: {
        id: inviterId,
      },
      select: {
        firstName: true,
        lastName: true,
      },
    });

    const inviterName = inviter
      ? `${inviter.firstName} ${inviter.lastName}`
      : workspace.name;

    const { token, code, expiresAt } = generateInviteCodes();
    const invitation = await this.prisma.workspaceInvitation.create({
      data: {
        workspaceId,
        invitedById: inviterId,
        email: normalizedEmail,
        role: dto.role,
        token,
        code,
        expiresAt,
      },
    });

    const frontendUrl = process.env.FRONTEND_URL || 'http://localhost:3000';
    const invitationUrl = `${frontendUrl}/onboarding?token=${token}&code=${code}`;

    try {
      await this.mailService.send({
        to: {
          email: normalizedEmail,
        },
        subject: `You have been invited to join ${workspace.name} on UltraLink`,
        template: 'workspace-invitation',
        context: {
          inviterName,
          workspaceName: workspace.name,
          role: dto.role,
          invitationUrl,
          invitationCode: code,
        },
      });
    } catch (error) {
      this.logger.error(
        `Failed to send invitation email to ${normalizedEmail}`,
        error,
      );
    }

    // Create an in-app notification if the invited person already has an account
    if (existingUser) {
      try {
        await this.notificationService.createNotification(
          existingUser.id,
          NotificationType.WORKSPACE_INVITATION,
          `You've been invited to ${workspace.name}`,
          `${inviterName} has invited you to join ${workspace.name} as ${dto.role.toLowerCase()}.`,
          {
            workspaceId,
            workspaceName: workspace.name,
            invitationToken: token,
            invitationCode: code,
            role: dto.role,
          },
        );
      } catch (error) {
        this.logger.error(
          `Failed to create in-app invitation notification for user ${existingUser.id}`,
          error,
        );
      }
    }

    return invitation;
  }

  async acceptInvitation(userId: string, dto: AcceptWorkspaceInvitationDto) {
    const invitation = await this.prisma.workspaceInvitation.findFirst({
      where: dto.token ? { token: dto.token } : { code: dto.code },
      include: {
        workspace: true,
        invitedBy: {
          select: {
            id: true,
            email: true,
            firstName: true,
            lastName: true,
          },
        },
      },
    });

    if (!invitation) {
      throw new NotFoundException('Invitation not found.');
    }

    if (invitation.expiresAt < new Date()) {
      throw new BadRequestException('Invitation has expired.');
    }

    if (invitation.acceptedAt) {
      throw new BadRequestException('Invitation has already been accepted.');
    }

    const user = await this.prisma.user.findUnique({
      where: {
        id: userId,
      },
    });
    if (!user) {
      throw new NotFoundException('User not found');
    }

    if (
      user.email.toLocaleLowerCase() !== invitation.email.toLocaleLowerCase()
    ) {
      throw new ForbiddenException('This invitation does not belong to you.');
    }

    const existingMember = await this.prisma.workspaceMember.findFirst({
      where: {
        workspaceId: invitation.workspaceId,
        userId,
      },
    });

    if (existingMember) {
      throw new ConflictException(
        'You are already a member of this workspace.',
      );
    }

    const workspace = await this.prisma.$transaction(async (tx) => {
      await tx.workspaceMember.create({
        data: {
          workspaceId: invitation.workspaceId,
          userId,
          role: invitation.role,
        },
      });

      await tx.workspaceInvitation.update({
        where: {
          id: invitation.id,
        },
        data: {
          acceptedAt: new Date(),
        },
      });

      return tx.workspace.findUnique({
        where: {
          id: invitation.workspaceId,
        },
      });
    });

    // Notify the inviter that the invitation has been accepted
    if (invitation.invitedBy?.email) {
      const frontendUrl = process.env.FRONTEND_URL || 'http://localhost:3000';
      const dashboardUrl = `${frontendUrl}/dashboard`;
      const memberFullName = `${user.firstName} ${user.lastName}`;

      try {
        await this.mailService.send({
          to: {
            email: invitation.invitedBy.email,
            name: `${invitation.invitedBy.firstName} ${invitation.invitedBy.lastName}`,
          },
          subject: `${memberFullName} accepted your invitation to ${invitation.workspace.name}`,
          template: 'workspace-invitation-accepted',
          context: {
            recipientName: invitation.invitedBy.firstName,
            memberFullName,
            memberEmail: user.email,
            workspaceName: invitation.workspace.name,
            role: invitation.role,
            dashboardUrl,
          },
        });
      } catch (error) {
        this.logger.error(
          `Failed to send invitation accepted notification to ${invitation.invitedBy.email}`,
          error,
        );
      }

      // Also send an in-app notification to the inviter
      try {
        await this.notificationService.createNotification(
          invitation.invitedBy.id,
          NotificationType.WORKSPACE_INVITATION,
          `${memberFullName} joined ${invitation.workspace.name}`,
          `${memberFullName} has accepted your invitation and is now a member of ${invitation.workspace.name}.`,
          {
            workspaceId: invitation.workspaceId,
            workspaceName: invitation.workspace.name,
            memberId: userId,
            memberFullName,
            role: invitation.role,
          },
        );
      } catch (error) {
        this.logger.error(
          `Failed to create in-app notification for inviter ${invitation.invitedBy.id}`,
          error,
        );
      }
    }

    return workspace;
  }
}
