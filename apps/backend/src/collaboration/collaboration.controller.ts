import { ClinicalCaseGuard } from '../auth/guards/clinical-case.guard';
import { RequireCasePermission } from '../auth/decorators/clinical-case-permission.decorator';
import {
  Body,
  Controller,
  Get,
  Param,
  ParseUUIDPipe,
  Post,
  Query,
  StreamableFile,
  UseGuards,
} from '@nestjs/common';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { WorkspaceGuard } from '../auth/guards/workspace.guard';
import {
  CollaborationAccess,
  WorkspaceOrCollaborationGuard,
} from '../auth/guards/workspace-or-collaboration.guard';
import { CurrentUser } from '../auth/decorators/current-user.decorator';
import { CollaborationService } from './collaboration.service';
import {
  ScheduleCollaborationDto,
  CollaborationSlotsDto,
  CollaborationResponseDto,
} from './collaboration.dto';

@Controller('workspaces/:workspaceId')
@UseGuards(JwtAuthGuard)
export class CollaborationController {
  constructor(private readonly service: CollaborationService) {}
  @RequireCasePermission('clinicalCase:schedule-collaboration')
  @UseGuards(WorkspaceGuard, ClinicalCaseGuard)
  @Get('cases/:caseId/collaboration-experts')
  experts(
    @Param('workspaceId', ParseUUIDPipe) workspaceId: string,
    @CurrentUser() user: { userId: string },
    @Param('caseId', ParseUUIDPipe) caseId: string,
  ) {
    return this.service.experts(workspaceId, caseId, user.userId);
  }
  @RequireCasePermission('clinicalCase:schedule-collaboration')
  @UseGuards(WorkspaceGuard, ClinicalCaseGuard)
  @Get('cases/:caseId/collaboration-slots')
  slots(
    @Param('workspaceId', ParseUUIDPipe) workspaceId: string,
    @CurrentUser() user: { userId: string },
    @Param('caseId', ParseUUIDPipe) caseId: string,
    @Query() query: CollaborationSlotsDto,
  ) {
    return this.service.slots(
      workspaceId,
      caseId,
      user.userId,
      query.expertId,
      query.date,
    );
  }
  @RequireCasePermission('clinicalCase:schedule-collaboration')
  @UseGuards(WorkspaceGuard, ClinicalCaseGuard)
  @Post('cases/:caseId/collaborations')
  create(
    @Param('workspaceId', ParseUUIDPipe) workspaceId: string,
    @CurrentUser() user: { userId: string },
    @Param('caseId', ParseUUIDPipe) caseId: string,
    @Body() dto: ScheduleCollaborationDto,
  ) {
    return this.service.create(workspaceId, caseId, user.userId, dto);
  }
  @CollaborationAccess('request')
  @UseGuards(WorkspaceOrCollaborationGuard)
  @Get('cases/:caseId/collaborations')
  caseRequests(
    @Param('workspaceId', ParseUUIDPipe) workspaceId: string,
    @CurrentUser() user: { userId: string },
    @Param('caseId', ParseUUIDPipe) caseId: string,
  ) {
    return this.service.list(workspaceId, user.userId, caseId);
  }
  @UseGuards(WorkspaceGuard)
  @Get('collaborations')
  list(
    @Param('workspaceId', ParseUUIDPipe) workspaceId: string,
    @CurrentUser() user: { userId: string },
  ) {
    return this.service.list(workspaceId, user.userId);
  }
  @CollaborationAccess('request')
  @UseGuards(WorkspaceOrCollaborationGuard)
  @Get('collaborations/:id')
  get(
    @Param('workspaceId', ParseUUIDPipe) workspaceId: string,
    @CurrentUser() user: { userId: string },
    @Param('id', ParseUUIDPipe) id: string,
  ) {
    return this.service.get(workspaceId, id, user.userId);
  }
  @CollaborationAccess('request')
  @UseGuards(WorkspaceOrCollaborationGuard)
  @Post('collaborations/:id/respond')
  respond(
    @Param('workspaceId', ParseUUIDPipe) workspaceId: string,
    @CurrentUser() user: { userId: string },
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: CollaborationResponseDto,
  ) {
    return this.service.respond(workspaceId, id, user.userId, dto.status);
  }
  @UseGuards(WorkspaceGuard)
  @Post('collaborations/:id/cancel')
  cancel(
    @Param('workspaceId', ParseUUIDPipe) workspaceId: string,
    @CurrentUser() user: { userId: string },
    @Param('id', ParseUUIDPipe) id: string,
  ) {
    return this.service.cancel(workspaceId, id, user.userId);
  }
  @CollaborationAccess('request')
  @UseGuards(WorkspaceOrCollaborationGuard)
  @Post('collaborations/:id/join')
  join(
    @Param('workspaceId', ParseUUIDPipe) workspaceId: string,
    @CurrentUser() user: { userId: string },
    @Param('id', ParseUUIDPipe) id: string,
  ) {
    return this.service.join(workspaceId, id, user.userId);
  }

  @CollaborationAccess('request')
  @UseGuards(WorkspaceOrCollaborationGuard)
  @Get('collaborations/:id/calendar')
  async calendar(
    @Param('workspaceId', ParseUUIDPipe) workspaceId: string,
    @Param('id', ParseUUIDPipe) id: string,
    @CurrentUser() user: { userId: string },
  ) {
    return new StreamableFile(
      Buffer.from(await this.service.calendar(workspaceId, id, user.userId)),
      {
        type: 'text/calendar; charset=utf-8',
        disposition: 'attachment; filename="collaboration-' + id + '.ics"',
      },
    );
  }
}
