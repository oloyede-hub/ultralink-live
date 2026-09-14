import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  Patch,
  Post,
  UseGuards,
} from '@nestjs/common';

import { WorkspaceService, WorkspaceForMember } from './workspace.service';

import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { WorkspaceGuard } from 'src/auth/guards/workspace.guard';
import { CurrentUser } from 'src/auth/decorators/current-user.decorator';
import { CreateWorkspaceDto } from './dto/create-workspace.dto';
import { InviteMemberDto } from './dto/invite-member.dto';
import { UpdateWorkspaceDto } from './dto/update-workspace.dto';
import { Role } from 'src/generated/prisma/enums';
import type { Workspace } from 'src/generated/prisma/client';
import { InvitationService } from './invitation.service';
import { WorkspaceRoles } from '../auth/decorators/workspace-roles.decorator';

@Controller('workspaces')
@UseGuards(JwtAuthGuard)
export class WorkspaceController {
  constructor(
    private readonly workspaceService: WorkspaceService,
    private readonly InvitationService: InvitationService,
  ) {}

  @Post()
  create(
    @CurrentUser()
    user: {
      userId: string;
      sessionId: string;
      role: Role | null;
    },
    @Body() dto: CreateWorkspaceDto,
  ) {
    return this.workspaceService.create(user.userId, dto);
  }

  @Get('me')
  findWorkspace(
    @CurrentUser()
    user: {
      userId: string;
      sessionId: string;
      role: Role | null;
    },
  ): Promise<WorkspaceForMember | null> {
    return this.workspaceService.findMyWorkspace(user.userId);
  }

  @Get('all')
  findWorkspaces(
    @CurrentUser()
    user: {
      userId: string;
      sessionId: string;
      role: Role | null;
    },
  ): Promise<Workspace[] | WorkspaceForMember[]> {
    return this.workspaceService.findWorkspaces(user.userId, user.role);
  }

  @Get(':workspaceId')
  @UseGuards(WorkspaceGuard)
  findOne(@Param('workspaceId') workspaceId: string): Promise<Workspace> {
    return this.workspaceService.findById(workspaceId);
  }

  @Patch(':workspaceId')
  @WorkspaceRoles('OWNER')
  @UseGuards(WorkspaceGuard)
  update(
    @Param('workspaceId') workspaceId: string,
    @Body() dto: UpdateWorkspaceDto,
  ): Promise<Workspace> {
    return this.workspaceService.updateWorkspace(workspaceId, dto);
  }

  @Delete(':workspaceId')
  @WorkspaceRoles('OWNER')
  @UseGuards(WorkspaceGuard)
  delete(@Param('workspaceId') workspaceId: string): Promise<Workspace> {
    return this.workspaceService.deleteWorkspace(workspaceId);
  }

  @Post(':workspaceId/invitations')
  @UseGuards(WorkspaceGuard)
  inviteMember(
    @Param('workspaceId') workspaceId: string,
    @CurrentUser()
    user: {
      userId: string;
      sessionId: string;
      role: Role | null;
    },
    @Body() dto: InviteMemberDto,
  ) {
    return this.InvitationService.createInvitation(
      workspaceId,
      user.userId,
      dto,
    );
  }
}
