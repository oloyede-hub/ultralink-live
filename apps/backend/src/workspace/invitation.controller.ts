import { Body, Controller, Post, UseGuards } from '@nestjs/common';

import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { CurrentUser } from '../auth/decorators/current-user.decorator';
import { Role } from 'src/generated/prisma/enums';

import { InvitationService } from './invitation.service';
import { AcceptWorkspaceInvitationDto } from './dto/accept-invitation.dto';

@Controller('workspace-invitations')
@UseGuards(JwtAuthGuard)
export class InvitationController {
  constructor(private readonly InvitationService: InvitationService) {}

  @Post('accept')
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
