import { Body, Controller, Get, Param, Post, UseGuards } from '@nestjs/common';

import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { CurrentUser } from '../auth/decorators/current-user.decorator';
import { Role } from 'src/generated/prisma/enums';

import { InvitationService } from './invitation.service';
import { AcceptWorkspaceInvitationDto } from './dto/accept-invitation.dto';

@Controller('workspace-invitations')
export class InvitationController {
  constructor(private readonly InvitationService: InvitationService) {}

  @Get(':token')
  getInvitation(@Param('token') token: string) {
    return this.InvitationService.getInvitation(token);
  }

  @Post('accept')
  @UseGuards(JwtAuthGuard)
  accept(
    @CurrentUser()
    user: {
      userId: string;
      sessionId: string;
      role: Role | null;
    },
    @Body() dto: AcceptWorkspaceInvitationDto,
  ) {
    return this.InvitationService.acceptInvitation(user.userId, dto);
  }
}
