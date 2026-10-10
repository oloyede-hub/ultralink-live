import { ManagerDashboardService } from './manager-dashboard.service';
import { ManagerDashboardQuery } from './manager-dashboard.dto';
import { OperatorDashboardService } from './operator-dashboard.service';
import { OperatorDashboardQuery } from './operator-dashboard.dto';
import { ExpertDashboardService } from './expert-dashboard.service';
import { ExpertDashboardQuery } from './expert-dashboard.dto';
import { OwnerDashboardService } from './owner-dashboard.service';
import { AnalyticsService } from './analytics.service';
import { AnalyticsQuery } from './analytics.dto';
import {
  BadRequestException,
  Body,
  Controller,
  Delete,
  Get,
  Param,
  ParseUUIDPipe,
  Query,
  Patch,
  Post,
  UploadedFile,
  UseGuards,
  UseInterceptors,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';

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
import { StorageService } from '../storage/storage.service';

interface UploadedWorkspaceLogo {
  buffer: Buffer;
  mimetype: string;
}

const workspaceLogoUploadOptions = {
  limits: { fileSize: 5 * 1024 * 1024, files: 1 },
  fileFilter: (
    _request: unknown,
    file: { mimetype: string },
    callback: (error: Error | null, acceptFile: boolean) => void,
  ) => {
    const acceptedTypes = [
      'image/jpeg',
      'image/png',
      'image/webp',
      'image/gif',
    ];
    const accepted = acceptedTypes.includes(file.mimetype);
    callback(
      accepted
        ? null
        : new BadRequestException('Upload a JPG, PNG, WebP or GIF image.'),
      accepted,
    );
  },
};

@Controller('workspaces')
@UseGuards(JwtAuthGuard)
export class WorkspaceController {
  constructor(
    private readonly workspaceService: WorkspaceService,
    private readonly storage: StorageService,
    private readonly ownerDashboard: OwnerDashboardService,
    private readonly analytics: AnalyticsService,
    private readonly managerDashboard: ManagerDashboardService,
    private readonly operatorDashboard: OperatorDashboardService,
    private readonly expertDashboard: ExpertDashboardService,
    private readonly InvitationService: InvitationService,
  ) {}

  @Post('logo-upload')
  @UseInterceptors(FileInterceptor('logo', workspaceLogoUploadOptions))
  async uploadLogo(@UploadedFile() file?: UploadedWorkspaceLogo) {
    if (!file) throw new BadRequestException('Choose an image to upload.');
    return {
      logoUrl: await this.storage.uploadWorkspaceLogo(
        file.buffer,
        file.mimetype,
      ),
    };
  }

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

  @Get(':workspaceId/analytics')
  @WorkspaceRoles('OWNER', 'MANAGER', 'EXPERT', 'OPERATOR')
  @UseGuards(WorkspaceGuard)
  analyticsSummary(
    @Param('workspaceId', ParseUUIDPipe) workspaceId: string,
    @CurrentUser() user: { userId: string },
    @Query() query: AnalyticsQuery,
  ) {
    return this.analytics.summary(workspaceId, user.userId, query);
  }

  @Get(':workspaceId/dashboard/manager')
  @WorkspaceRoles('MANAGER')
  @UseGuards(WorkspaceGuard)
  managerSummary(
    @Param('workspaceId') workspaceId: string,
    @CurrentUser() user: { userId: string },
    @Query() query: ManagerDashboardQuery,
  ) {
    return this.managerDashboard.summary(workspaceId, user.userId, query);
  }

  @Get(':workspaceId/dashboard/operator')
  @WorkspaceRoles('OPERATOR')
  @UseGuards(WorkspaceGuard)
  operatorSummary(
    @Param('workspaceId') workspaceId: string,
    @CurrentUser() user: { userId: string },
    @Query() query: OperatorDashboardQuery,
  ) {
    return this.operatorDashboard.summary(workspaceId, user.userId, query);
  }

  @Get(':workspaceId/dashboard/expert')
  @WorkspaceRoles('EXPERT')
  @UseGuards(WorkspaceGuard)
  expertSummary(
    @Param('workspaceId') workspaceId: string,
    @CurrentUser() user: { userId: string },
    @Query() query: ExpertDashboardQuery,
  ) {
    return this.expertDashboard.summary(workspaceId, user.userId, query);
  }

  @Get(':workspaceId/dashboard/owner')
  @WorkspaceRoles('OWNER')
  @UseGuards(WorkspaceGuard)
  ownerSummary(@Param('workspaceId') workspaceId: string) {
    return this.ownerDashboard.summary(workspaceId);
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

  @Get(':workspaceId/invitations/email-suggestions')
  @WorkspaceRoles('OWNER', 'MANAGER')
  @UseGuards(WorkspaceGuard)
  suggestInviteeEmails(
    @Param('workspaceId') workspaceId: string,
    @Query('q') query: string,
  ) {
    return this.InvitationService.suggestEmails(workspaceId, query);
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
