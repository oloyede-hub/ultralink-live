import { ClinicalCaseGuard } from '../auth/guards/clinical-case.guard';
import { RequireCasePermission } from '../auth/decorators/clinical-case-permission.decorator';
import {
  Body,
  Controller,
  Get,
  Param,
  ParseUUIDPipe,
  Post,
  UseGuards,
} from '@nestjs/common';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { WorkspaceGuard } from '../auth/guards/workspace.guard';
import {
  CollaborationAccess,
  WorkspaceOrCollaborationGuard,
} from '../auth/guards/workspace-or-collaboration.guard';
import { CurrentUser } from '../auth/decorators/current-user.decorator';
import { LiveExpertService } from './live-expert.service';
import {
  CreateLiveRequestDto,
  RespondLiveRequestDto,
  SessionMessageDto,
} from './live-expert.dto';
import { LiveRoomService } from './live-room.service';

@Controller('workspaces/:workspaceId')
@UseGuards(JwtAuthGuard)
export class LiveExpertController {
  constructor(
    private readonly requests: LiveExpertService,
    private readonly rooms: LiveRoomService,
  ) {}

  @RequireCasePermission('clinicalCase:request-live-expert')
  @UseGuards(WorkspaceGuard, ClinicalCaseGuard)
  @Get('cases/:caseId/available-experts')
  available(
    @Param('workspaceId', ParseUUIDPipe) workspaceId: string,
    @Param('caseId', ParseUUIDPipe) caseId: string,
    @CurrentUser() user: { userId: string },
  ) {
    return this.requests.available(workspaceId, caseId, user.userId);
  }
  @RequireCasePermission('clinicalCase:request-live-expert')
  @UseGuards(WorkspaceGuard, ClinicalCaseGuard)
  @Post('cases/:caseId/live-expert-requests')
  create(
    @Param('workspaceId', ParseUUIDPipe) workspaceId: string,
    @Param('caseId', ParseUUIDPipe) caseId: string,
    @CurrentUser() user: { userId: string },
    @Body() dto: CreateLiveRequestDto,
  ) {
    return this.requests.create(workspaceId, caseId, user.userId, dto);
  }
  @UseGuards(WorkspaceGuard)
  @Get('live-expert-requests/incoming')
  incoming(
    @Param('workspaceId', ParseUUIDPipe) workspaceId: string,
    @CurrentUser() user: { userId: string },
  ) {
    return this.requests.incoming(workspaceId, user.userId);
  }
  @UseGuards(WorkspaceGuard)
  @Get('live-expert-requests/:requestId')
  get(
    @Param('workspaceId', ParseUUIDPipe) workspaceId: string,
    @Param('requestId', ParseUUIDPipe) requestId: string,
    @CurrentUser() user: { userId: string },
  ) {
    return this.requests.get(workspaceId, requestId, user.userId);
  }
  @UseGuards(WorkspaceGuard)
  @Post('live-expert-requests/:requestId/cancel')
  cancel(
    @Param('workspaceId', ParseUUIDPipe) workspaceId: string,
    @Param('requestId', ParseUUIDPipe) requestId: string,
    @CurrentUser() user: { userId: string },
  ) {
    return this.requests.cancel(workspaceId, requestId, user.userId);
  }
  @UseGuards(WorkspaceGuard)
  @Post('live-expert-requests/:requestId/respond')
  respond(
    @Param('workspaceId', ParseUUIDPipe) workspaceId: string,
    @Param('requestId', ParseUUIDPipe) requestId: string,
    @CurrentUser() user: { userId: string },
    @Body() dto: RespondLiveRequestDto,
  ) {
    return this.requests.respond(
      workspaceId,
      requestId,
      user.userId,
      dto.status,
    );
  }
  @CollaborationAccess('session')
  @UseGuards(WorkspaceOrCollaborationGuard)
  @Get('live-sessions/:sessionId')
  room(
    @Param('workspaceId', ParseUUIDPipe) workspaceId: string,
    @Param('sessionId', ParseUUIDPipe) sessionId: string,
    @CurrentUser() user: { userId: string },
  ) {
    return this.rooms.get(workspaceId, sessionId, user.userId);
  }
  @CollaborationAccess('session')
  @UseGuards(WorkspaceOrCollaborationGuard)
  @Post('live-sessions/:sessionId/join')
  join(
    @Param('workspaceId', ParseUUIDPipe) workspaceId: string,
    @Param('sessionId', ParseUUIDPipe) sessionId: string,
    @CurrentUser() user: { userId: string },
  ) {
    return this.rooms.join(workspaceId, sessionId, user.userId);
  }
  @CollaborationAccess('session')
  @UseGuards(WorkspaceOrCollaborationGuard)
  @Post('live-sessions/:sessionId/end')
  end(
    @Param('workspaceId', ParseUUIDPipe) workspaceId: string,
    @Param('sessionId', ParseUUIDPipe) sessionId: string,
    @CurrentUser() user: { userId: string },
  ) {
    return this.rooms.end(workspaceId, sessionId, user.userId);
  }
  @CollaborationAccess('session')
  @UseGuards(WorkspaceOrCollaborationGuard)
  @Post('live-sessions/:sessionId/leave')
  leave(
    @Param('workspaceId', ParseUUIDPipe) workspaceId: string,
    @Param('sessionId', ParseUUIDPipe) sessionId: string,
    @CurrentUser() user: { userId: string },
  ) {
    return this.rooms.leave(workspaceId, sessionId, user.userId);
  }

  @CollaborationAccess('session')
  @UseGuards(WorkspaceOrCollaborationGuard)
  @Get('live-sessions/:sessionId/messages')
  messages(
    @Param('workspaceId', ParseUUIDPipe) workspaceId: string,
    @Param('sessionId', ParseUUIDPipe) sessionId: string,
    @CurrentUser() user: { userId: string },
  ) {
    return this.rooms.messages(workspaceId, sessionId, user.userId);
  }
  @CollaborationAccess('session')
  @UseGuards(WorkspaceOrCollaborationGuard)
  @Post('live-sessions/:sessionId/messages')
  message(
    @Param('workspaceId', ParseUUIDPipe) workspaceId: string,
    @Param('sessionId', ParseUUIDPipe) sessionId: string,
    @CurrentUser() user: { userId: string },
    @Body() dto: SessionMessageDto,
  ) {
    return this.rooms.send(workspaceId, sessionId, user.userId, dto.content);
  }
}
