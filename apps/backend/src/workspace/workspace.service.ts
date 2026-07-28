import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';

import { WorkspaceRole } from 'src/generated/prisma/enums';

import { PrismaService } from '../prisma/prisma.service';
import { CreateWorkspaceDto } from './dto/create-workspace.dto';
import { InviteMemberDto } from './dto/invite-member.dto';
import { UsersService } from 'src/users/users.service';
import { generateInviteCodes } from 'src/utils/generateCode';
import { AcceptWorkspaceInvitationDto } from './dto/accept-invitation.dto';

@Injectable()
export class WorkspaceService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly userService: UsersService,
  ) {}

  async create(userId: string, dto: CreateWorkspaceDto) {
    // Check if the user already owns a workspace
    const existingWorkspace = await this.prisma.workspace.findFirst({
      where: {
        ownerId: userId,
      },
    });

    if (existingWorkspace) {
      throw new BadRequestException('You already own a workspace.');
    }

    const slug = dto.slug?.trim() ? dto.slug.trim() : this.toSlug(dto.name);

    const slugExists = await this.prisma.workspace.findUnique({
      where: {
        slug,
      },
    });

    if (slugExists) {
      throw new ConflictException('Workspace slug already exists.');
    }

    const workspace = await this.prisma.$transaction(async (tx) => {
      const workspace = await tx.workspace.create({
        data: {
          name: dto.name,
          slug,
          description: dto.description,
          logoUrl: dto.logoUrl,
          ownerId: userId,
        },
      });

      await tx.workspaceMember.create({
        data: {
          workspaceId: workspace.id,
          userId,
          role: WorkspaceRole.OWNER,
        },
      });

      return workspace;
    });

    return workspace;
  }

  private toSlug(value: string) {
    return value
      .trim()
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/(^-|-$)/g, '')
      .slice(0, 50);
  }

  async findMyWorkspace(userId: string) {
    const membership = await this.prisma.workspaceMember.findFirst({
      where: {
        userId,
      },
      include: {
        workspace: true,
      },
    });

    if (!membership) {
      return null;
    }

    return {
      workspace: membership.workspace,
      member: {
        id: membership.id,
        role: membership.role,
      },
    };
  }

  async inviteMember(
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
    if (workspace.ownerId !== inviterId) {
      throw new ForbiddenException('You are not allowed to invite members.');
    }

    const existingInvitation = await this.prisma.workspaceInvitation.findFirst({
      where: {
        workspaceId,
        email: dto.email,
        acceptedAt: null,
      },
    });

    if (existingInvitation) {
      throw new ConflictException('An invitation has already been sent.');
    }

    // Prevent inviting existing member
    const existingUser = await this.prisma.user.findUnique({
      where: {
        email: dto.email,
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
        email: dto.email,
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
    // Finding existing memeber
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
