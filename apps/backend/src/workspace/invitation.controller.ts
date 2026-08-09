import { Body, Controller, Post, UseGuards } from '@nestjs/common';

import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { CurrentUser } from '../auth/decorators/current-user.decorator';
import * as jwtPayloadType from 'src/auth/types/jwt-payload.type';

import { InvitationService } from './invitation.service';
import { AcceptWorkspaceInvitationDto } from './dto/accept-invitation.dto';

@Controller('workspace-invitations')
@UseGuards(JwtAuthGuard)
export class InvitationController {
  constructor(private readonly invitationService: InvitationService) {}

  @Post('accept')
  accept(
    @CurrentUser() user: jwtPayloadType.JwtPayload,
    @Body() dto: AcceptWorkspaceInvitationDto,
  ) {
    return this.invitationService.acceptInvitation(user.sub, dto);
  }
}
