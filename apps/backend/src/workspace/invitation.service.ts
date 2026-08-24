import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';

import { PrismaService } from '../prisma/prisma.service';
import { AcceptWorkspaceInvitationDto } from './dto/accept-invitation.dto';
import { InviteMemberDto } from './dto/invite-member.dto';
import { generateInviteCodes } from 'src/utils/generateCode';
import { WorkspaceRole } from 'src/generated/prisma/enums';

@Injectable()
export class InvitationService {
  constructor(private readonly prisma: PrismaService) {}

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

    return invitation;
  }

  async acceptInvitation(userId: string, dto: AcceptWorkspaceInvitationDto) {
    const invitation = await this.prisma.workspaceInvitation.findFirst({
      where: dto.token ? { token: dto.token } : { code: dto.code },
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

    return this.prisma.$transaction(async (tx) => {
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
  }
}
