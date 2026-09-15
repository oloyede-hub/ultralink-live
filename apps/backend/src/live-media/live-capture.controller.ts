import {
  Body,
  Controller,
  Get,
  Param,
  ParseUUIDPipe,
  Post,
  UploadedFiles,
  UseGuards,
  UseInterceptors,
} from '@nestjs/common';
import { FilesInterceptor } from '@nestjs/platform-express';
import { IsString, IsUUID, MaxLength } from 'class-validator';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import {
  CollaborationAccess,
  WorkspaceOrCollaborationGuard,
} from '../auth/guards/workspace-or-collaboration.guard';
import { CurrentUser } from '../auth/decorators/current-user.decorator';
import {
  CaseUploadCleanupInterceptor,
  caseUploadOptions,
  UploadedCaseFile,
} from '../clinical-case/clinical-case-upload';
import { LiveCaptureService } from './live-capture.service';
class CaptureDto {
  @IsUUID() requestId: string;
  @IsString() @MaxLength(50000) metadata: string;
}
@Controller('workspaces/:workspaceId/live-sessions/:sessionId/captures')
@CollaborationAccess('session')
@UseGuards(JwtAuthGuard, WorkspaceOrCollaborationGuard)
export class LiveCaptureController {
  constructor(private readonly captures: LiveCaptureService) {}
  @Post()
  @UseInterceptors(
    CaseUploadCleanupInterceptor,
    FilesInterceptor('frames', 2, {
      ...caseUploadOptions,
      limits: {
        fileSize: 8 * 1024 * 1024,
        files: 2,
        fields: 2,
        fieldSize: 50000,
        parts: 4,
      },
    }),
  )
  save(
    @Param('workspaceId', ParseUUIDPipe) w: string,
    @Param('sessionId', ParseUUIDPipe) s: string,
    @CurrentUser() u: { userId: string },
    @Body() dto: CaptureDto,
    @UploadedFiles() files: UploadedCaseFile[] = [],
  ) {
    return this.captures.save(
      w,
      s,
      u.userId,
      dto.requestId,
      dto.metadata,
      files,
    );
  }
  @Get() list(
    @Param('workspaceId', ParseUUIDPipe) w: string,
    @Param('sessionId', ParseUUIDPipe) s: string,
    @CurrentUser() u: { userId: string },
  ) {
    return this.captures.list(w, s, u.userId);
  }
  @Get(':id') image(
    @Param('workspaceId', ParseUUIDPipe) w: string,
    @Param('sessionId', ParseUUIDPipe) s: string,
    @CurrentUser() u: { userId: string },
    @Param('id', ParseUUIDPipe) id: string,
  ) {
    return this.captures.image(w, s, u.userId, id);
  }
}
