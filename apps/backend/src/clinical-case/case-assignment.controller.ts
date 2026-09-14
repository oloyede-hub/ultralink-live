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
import { ClinicalCaseGuard } from '../auth/guards/clinical-case.guard';
import { RequireCasePermission } from '../auth/decorators/clinical-case-permission.decorator';
import { CurrentUser } from '../auth/decorators/current-user.decorator';
import { CaseAssignmentService } from './case-assignment.service';
import { CaseDiscussionService } from './case-discussion.service';
import {
  AssignExpertsDto,
  AssignmentResponseDto,
  CaseMessageDto,
} from './case-assignment.dto';

@Controller('workspaces/:workspaceId/cases/:caseId')
@RequireCasePermission('clinicalCase:read')
@UseGuards(JwtAuthGuard, WorkspaceGuard, ClinicalCaseGuard)
export class CaseAssignmentController {
  constructor(
    private readonly assignments: CaseAssignmentService,
    private readonly discussion: CaseDiscussionService,
  ) {}

  @Get('assignment-experts')
  @RequireCasePermission('clinicalCase:assign')
  experts(
    @Param('workspaceId', ParseUUIDPipe) workspaceId: string,
    @Param('caseId', ParseUUIDPipe) caseId: string,
  ) {
    return this.assignments.experts(workspaceId, caseId);
  }
  @Get('assignments')
  list(
    @Param('workspaceId', ParseUUIDPipe) workspaceId: string,
    @Param('caseId', ParseUUIDPipe) caseId: string,
  ) {
    return this.assignments.list(workspaceId, caseId);
  }
  @Post('assignments/batch')
  @RequireCasePermission('clinicalCase:assign')
  send(
    @Param('workspaceId', ParseUUIDPipe) workspaceId: string,
    @Param('caseId', ParseUUIDPipe) caseId: string,
    @CurrentUser() user: { userId: string },
    @Body() dto: AssignExpertsDto,
  ) {
    return this.assignments.send(workspaceId, caseId, user.userId, dto);
  }
  @Post('assignments/:id/respond')
  respond(
    @Param('workspaceId', ParseUUIDPipe) workspaceId: string,
    @Param('caseId', ParseUUIDPipe) caseId: string,
    @Param('id', ParseUUIDPipe) id: string,
    @CurrentUser() user: { userId: string },
    @Body() dto: AssignmentResponseDto,
  ) {
    return this.assignments.respond(workspaceId, caseId, id, user.userId, dto);
  }
  @Get('discussion')
  messages(
    @Param('workspaceId', ParseUUIDPipe) workspaceId: string,
    @Param('caseId', ParseUUIDPipe) caseId: string,
  ) {
    return this.discussion.list(workspaceId, caseId);
  }
  @RequireCasePermission('clinicalCase:message')
  @Post('discussion')
  message(
    @Param('workspaceId', ParseUUIDPipe) workspaceId: string,
    @Param('caseId', ParseUUIDPipe) caseId: string,
    @CurrentUser() user: { userId: string },
    @Body() dto: CaseMessageDto,
  ) {
    return this.discussion.send(workspaceId, caseId, user.userId, dto.content);
  }
}
