import {
  Body,
  Controller,
  Get,
  Param,
  Post,
  Query,
  UseGuards,
} from '@nestjs/common';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { WorkspaceGuard } from '../auth/guards/workspace.guard';
import { CurrentUser } from '../auth/decorators/current-user.decorator';
import { CreateWorkspaceMessageDto } from './dto/create-workspace-message.dto';
import { WorkspaceMessageService } from './workspace-message.service';

@Controller('workspaces/:workspaceId/messages')
@UseGuards(JwtAuthGuard, WorkspaceGuard)
export class WorkspaceMessageController {
  constructor(private readonly messages: WorkspaceMessageService) {}

  @Get()
  list(
    @Param('workspaceId') workspaceId: string,
    @CurrentUser() user: { userId: string },
    @Query('participantId') participantId?: string,
  ) {
    return this.messages.list(workspaceId, user.userId, participantId);
  }

  @Post()
  create(
    @Param('workspaceId') workspaceId: string,
    @CurrentUser() user: { userId: string },
    @Body() dto: CreateWorkspaceMessageDto,
  ) {
    return this.messages.create(
      workspaceId,
      user.userId,
      dto.content,
      dto.recipientId,
    );
  }
}
