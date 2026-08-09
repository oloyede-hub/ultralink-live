import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  Patch,
  UseGuards,
} from '@nestjs/common';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { WorkspaceGuard } from 'src/auth/guards/workspace.guard';
import { WorkspaceMemberService } from './workspace-member.service';
import { UpdateWorkspaceMemberDto } from './dto/update-workspace-member.dto';

@Controller('workspaces/:workspaceId/members')
@UseGuards(JwtAuthGuard, WorkspaceGuard)
export class WorkspaceMemberController {
  constructor(
    private readonly workspaceMemberService: WorkspaceMemberService,
  ) {}

  @Get()
  listMembers(@Param('workspaceId') workspaceId: string) {
    return this.workspaceMemberService.listMembers(workspaceId);
  }

  @Get(':userId')
  getMember(
    @Param('workspaceId') workspaceId: string,
    @Param('userId') userId: string,
  ) {
    return this.workspaceMemberService.getMember(workspaceId, userId);
  }

  @Patch(':userId')
  updateMemberRole(
    @Param('workspaceId') workspaceId: string,
    @Param('userId') userId: string,
    @Body() dto: UpdateWorkspaceMemberDto,
  ) {
    return this.workspaceMemberService.updateMemberRole(
      workspaceId,
      userId,
      dto.role,
    );
  }

  @Delete(':userId')
  removeMember(
    @Param('workspaceId') workspaceId: string,
    @Param('userId') userId: string,
  ) {
    return this.workspaceMemberService.removeMember(workspaceId, userId);
  }
}
