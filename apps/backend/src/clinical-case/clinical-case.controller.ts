import {
  Body,
  Controller,
  Get,
  Param,
  ParseUUIDPipe,
  Post,
  Query,
  UploadedFiles,
  UseGuards,
  UseInterceptors,
} from '@nestjs/common';
import { FilesInterceptor } from '@nestjs/platform-express';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { WorkspaceGuard } from '../auth/guards/workspace.guard';
import {
  CollaborationAccess,
  WorkspaceOrCollaborationGuard,
} from '../auth/guards/workspace-or-collaboration.guard';
import { CurrentUser } from '../auth/decorators/current-user.decorator';
import { ClinicalCaseService } from './clinical-case.service';
import { CreateClinicalCaseDto } from './create-clinical-case.dto';
import { ClinicalCaseGuard } from '../auth/guards/clinical-case.guard';
import { RequireCasePermission } from '../auth/decorators/clinical-case-permission.decorator';
import { CaseListService } from './case-list.service';
import { AssignCaseDto, ListCasesDto } from './list-cases.dto';
import {
  CaseUploadCleanupInterceptor,
  caseUploadOptions,
  type UploadedCaseFile,
} from './clinical-case-upload';

@Controller('workspaces/:workspaceId/cases')
@RequireCasePermission('clinicalCase:read')
@UseGuards(JwtAuthGuard, ClinicalCaseGuard)
export class ClinicalCaseController {
  constructor(
    private readonly cases: ClinicalCaseService,
    private readonly listing: CaseListService,
  ) {}

  @UseGuards(WorkspaceGuard)
  @Get()
  list(
    @Param('workspaceId', ParseUUIDPipe) workspaceId: string,
    @CurrentUser() user: { userId: string },
    @Query() query: ListCasesDto,
  ) {
    return this.listing.list(workspaceId, user.userId, query);
  }

  @UseGuards(WorkspaceGuard)
  @Get('experts')
  experts(@Param('workspaceId', ParseUUIDPipe) workspaceId: string) {
    return this.listing.experts(workspaceId);
  }

  @UseGuards(WorkspaceGuard)
  @RequireCasePermission('clinicalCase:assign')
  @Post(':caseId/assignments')
  assign(
    @Param('workspaceId', ParseUUIDPipe) workspaceId: string,
    @Param('caseId', ParseUUIDPipe) caseId: string,
    @CurrentUser() user: { userId: string },
    @Body() dto: AssignCaseDto,
  ) {
    return this.listing.assign(workspaceId, caseId, user.userId, dto.expertId);
  }

  @UseGuards(WorkspaceGuard)
  @RequireCasePermission('clinicalCase:create')
  @Post()
  @UseInterceptors(
    CaseUploadCleanupInterceptor,
    FilesInterceptor('attachments', 10, caseUploadOptions),
  )
  create(
    @Param('workspaceId', ParseUUIDPipe) workspaceId: string,
    @CurrentUser() user: { userId: string },
    @Body() dto: CreateClinicalCaseDto,
    @UploadedFiles() files: UploadedCaseFile[] = [],
  ) {
    return this.cases.create(workspaceId, user.userId, dto, files);
  }

  @CollaborationAccess('case')
  @UseGuards(WorkspaceOrCollaborationGuard)
  @Get(':caseId')
  get(
    @Param('workspaceId', ParseUUIDPipe) workspaceId: string,
    @Param('caseId', ParseUUIDPipe) caseId: string,
  ) {
    return this.cases.get(workspaceId, caseId);
  }

  @CollaborationAccess('case')
  @UseGuards(WorkspaceOrCollaborationGuard)
  @Get(':caseId/attachments/:attachmentId')
  download(
    @Param('workspaceId', ParseUUIDPipe) workspaceId: string,
    @Param('caseId', ParseUUIDPipe) caseId: string,
    @Param('attachmentId', ParseUUIDPipe) attachmentId: string,
  ) {
    return this.cases.download(workspaceId, caseId, attachmentId);
  }
}
