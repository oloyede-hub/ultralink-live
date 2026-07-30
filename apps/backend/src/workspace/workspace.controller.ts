import {
  Body,
  Controller,
  Get,
  Param,
  // Patch,
  Post,
  UseGuards,
} from '@nestjs/common';

import { WorkspaceService } from './workspace.service';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { CurrentUser } from 'src/auth/decorators/current-user.decorator';
import * as jwtPayloadType from 'src/auth/types/jwt-payload.type';
import { CreateWorkspaceDto } from './dto/create-workspace.dto';
import { InviteMemberDto } from './dto/invite-member.dto';
import { Role } from 'src/generated/prisma/enums';

@Controller('workspaces')
@UseGuards(JwtAuthGuard)
export class WorkspaceController {
  constructor(private readonly workspaceService: WorkspaceService) {}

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
    console.log(user.userId);
    return this.workspaceService.create(user.userId, dto);
  }

  @Get('me')
  findMyWorkspace(@CurrentUser() user: jwtPayloadType.JwtPayload) {
    return this.workspaceService.findMyWorkspace(user.sub);
  }

  @Post(':workspaceId/invitations')
  inviteMember(
    @Param('workspaceId') workspaceId: string,
    @CurrentUser() user: jwtPayloadType.JwtPayload,
    @Body() dto: InviteMemberDto,
  ) {
    return this.workspaceService.inviteMember(workspaceId, user.sub, dto);
  }
}
