import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  GoneException,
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

  async suggestEmails(workspaceId: string, query: unknown) {
    if (typeof query !== 'string') return [];
    const search = query.trim();
    if (search.length < 2 || search.length > 254) return [];
    return this.prisma.user.findMany({
      where: {
        deletedAt: null,
        email: { contains: search, mode: 'insensitive' },
        workspaceMemberships: { none: { workspaceId } },
      },
      select: { email: true },
      orderBy: { email: 'asc' },
      take: 8,
    });
  }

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
        revokedAt: null,
        expiresAt: { gt: new Date() },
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
    const invitationUrl = `${frontendUrl}/invite/${token}`;

    try {
      if (existingUser?.emailNotifications !== false)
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

  async getInvitation(token: string) {
    const invitation = await this.prisma.workspaceInvitation.findUnique({
      where: { token },
      select: {
        email: true,
        role: true,
        expiresAt: true,
        acceptedAt: true,
        revokedAt: true,
        workspace: {
          select: { name: true },
        },
      },
    });

    if (!invitation) {
      throw new NotFoundException('Invitation not found.');
    }

    const workspaceName = (
      invitation as unknown as { workspace: { name: string } }
    ).workspace.name;

    const status = invitation.revokedAt
      ? 'REVOKED'
      : invitation.acceptedAt
        ? 'ACCEPTED'
        : invitation.expiresAt <= new Date()
          ? 'EXPIRED'
          : 'PENDING';

    if (status !== 'PENDING') {
      const messages = {
        ACCEPTED: 'Invitation has already been accepted.',
        EXPIRED: 'Invitation has expired.',
        REVOKED: 'Invitation has been revoked.',
        PENDING: '',
      };
      throw new GoneException({ status, message: messages[status] });
    }

    const existingUser = await this.prisma.user.findUnique({
      where: { email: invitation.email },
      select: { id: true },
    });

    return {
      workspaceName,
      email: invitation.email,
      role: invitation.role,
      status,
      expiresAt: invitation.expiresAt,
      hasAccount: Boolean(existingUser),
    };
  }

  async acceptInvitation(userId: string, dto: AcceptWorkspaceInvitationDto) {
    if (!dto.token?.trim() && !dto.code?.trim()) {
      throw new BadRequestException('An invitation token or code is required.');
    }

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

    if (invitation.revokedAt) {
      throw new BadRequestException('Invitation has been revoked.');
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
      user.email.trim().toLowerCase() !== invitation.email.trim().toLowerCase()
    ) {
      throw new ForbiddenException('This invitation does not belong to you.');
    }

    let workspace: Awaited<ReturnType<typeof this.prisma.workspace.findUnique>>;
    try {
      workspace = await this.prisma.$transaction(async (tx) => {
        const currentInvitation = await tx.workspaceInvitation.findUnique({
          where: { id: invitation.id },
        });

        if (!currentInvitation) {
          throw new NotFoundException('Invitation not found.');
        }
        if (currentInvitation.revokedAt) {
          throw new BadRequestException('Invitation has been revoked.');
        }
        if (currentInvitation.acceptedAt) {
          throw new ConflictException('Invitation has already been accepted.');
        }
        if (currentInvitation.expiresAt <= new Date()) {
          throw new BadRequestException('Invitation has expired.');
        }

        const currentWorkspace = await tx.workspace.findUnique({
          where: { id: currentInvitation.workspaceId },
        });
        if (!currentWorkspace) {
          throw new NotFoundException('Workspace not found.');
        }

        const existingMember = await tx.workspaceMember.findUnique({
          where: {
            workspaceId_userId: {
              workspaceId: currentInvitation.workspaceId,
              userId,
            },
          },
        });
        if (existingMember) {
          throw new ConflictException(
            'You are already a member of this workspace.',
          );
        }

        await tx.workspaceMember.create({
          data: {
            workspaceId: currentInvitation.workspaceId,
            userId,
            role: currentInvitation.role,
          },
        });

        const consumed = await tx.workspaceInvitation.updateMany({
          where: {
            id: currentInvitation.id,
            acceptedAt: null,
            revokedAt: null,
            expiresAt: { gt: new Date() },
          },
          data: { acceptedAt: new Date() },
        });

        if (consumed.count !== 1) {
          throw new ConflictException('Invitation is no longer available.');
        }

        return currentWorkspace;
      });
    } catch (error) {
      if (
        typeof error === 'object' &&
        error !== null &&
        'code' in error &&
        (error as { code?: unknown }).code === 'P2002'
      ) {
        throw new ConflictException(
          'You are already a member of this workspace or the invitation was accepted.',
        );
      }
      throw error;
    }

    if (!workspace) {
      throw new NotFoundException('Workspace not found.');
    }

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
