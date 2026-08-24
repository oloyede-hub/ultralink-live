import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';

import { Role, WorkspaceRole } from 'src/generated/prisma/enums';

import { CreateWorkspaceDto } from './dto/create-workspace.dto';
import { UpdateWorkspaceDto } from './dto/update-workspace.dto';
import { PrismaService } from 'src/prisma/prisma.service';
import { Workspace } from 'src/generated/prisma/client';

export type WorkspaceForMember = {
  workspace: Workspace;
  member: {
    id: string;
    role: WorkspaceRole;
  };
};

@Injectable()
export class WorkspaceService {
  constructor(private readonly prisma: PrismaService) {}

  async create(userId: string, dto: CreateWorkspaceDto): Promise<Workspace> {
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

  async findWorkspaces(
    userId: string,
    role: Role | null,
  ): Promise<Workspace[] | WorkspaceForMember[]> {
    if (role === Role.SUPER_ADMIN) {
      return this.prisma.workspace.findMany();
    }

    const memberships = await this.prisma.workspaceMember.findMany({
      where: { userId },
      include: { workspace: true },
    });

    return memberships.map((membership) => ({
      workspace: membership.workspace,
      member: {
        id: membership.id,
        role: membership.role,
      },
    }));
  }

  async findMyWorkspace(userId: string) {
    const ownerMembership = await this.prisma.workspaceMember.findFirst({
      where: {
        userId,
        role: WorkspaceRole.OWNER,
      },
      select: {
        id: true,
        role: true,
        workspace: true,
      },
    });

    const membership =
      ownerMembership ||
      (await this.prisma.workspaceMember.findFirst({
        where: {
          userId,
        },
        orderBy: {
          createdAt: 'desc',
        },
        select: {
          id: true,
          role: true,
          workspace: true,
        },
      }));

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

  async findById(workspaceId: string): Promise<Workspace> {
    const workspace = await this.prisma.workspace.findUnique({
      where: { id: workspaceId },
    });

    if (!workspace) {
      throw new NotFoundException('Workspace not found.');
    }

    return workspace;
  }

  async updateWorkspace(
    workspaceId: string,
    dto: UpdateWorkspaceDto,
  ): Promise<Workspace> {
    return this.prisma.workspace.update({
      where: { id: workspaceId },
      data: {
        name: dto.name,
        description: dto.description,
        logoUrl: dto.logoUrl,
      },
    });
  }

  async deleteWorkspace(workspaceId: string): Promise<Workspace> {
    return this.prisma.workspace.delete({
      where: { id: workspaceId },
    });
  }
}
