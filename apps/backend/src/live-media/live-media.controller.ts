import { LiveKitService } from './livekit.service';
import {
  Body,
  Controller,
  Delete,
  Get,
  Header,
  Param,
  ParseUUIDPipe,
  Post,
  UseGuards,
} from '@nestjs/common';
import { IsString, Length } from 'class-validator';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import {
  CollaborationAccess,
  WorkspaceOrCollaborationGuard,
} from '../auth/guards/workspace-or-collaboration.guard';
import { CurrentUser } from '../auth/decorators/current-user.decorator';
import { LiveCameraService } from './live-camera.service';
import { LiveMediaAccessService } from './live-media-access.service';
class RedeemCameraDto {
  @IsString() @Length(43, 43) token: string;
}
@Controller('live-camera')
export class LiveCameraController {
  constructor(private readonly camera: LiveCameraService) {}
  @Post('redeem') redeem(@Body() dto: RedeemCameraDto) {
    return this.camera.redeem(dto.token);
  }
}
@Controller('workspaces/:workspaceId/live-sessions/:sessionId/media')
@UseGuards(JwtAuthGuard, WorkspaceOrCollaborationGuard)
@CollaborationAccess('session')
export class LiveMediaController {
  constructor(
    private readonly camera: LiveCameraService,
    private readonly access: LiveMediaAccessService,
    private readonly livekit: LiveKitService,
  ) {}
  @Get('config') async config(
    @Param('workspaceId', ParseUUIDPipe) w: string,
    @Param('sessionId', ParseUUIDPipe) s: string,
    @CurrentUser() u: { userId: string },
  ) {
    await this.access.authorize(w, s, u.userId, false);
    return { provider: 'LIVEKIT', configured: this.livekit.configured() };
  }
  @Header('Cache-Control', 'no-store')
  @Get('token')
  async token(
    @Param('workspaceId', ParseUUIDPipe) w: string,
    @Param('sessionId', ParseUUIDPipe) s: string,
    @CurrentUser() u: { userId: string },
  ) {
    const participant = await this.access.authorize(w, s, u.userId, true);
    return this.livekit.grant({
      workspaceId: w,
      sessionId: s,
      userId: u.userId,
      role: participant.role,
      name: [
        participant.member.user.firstName,
        participant.member.user.lastName,
      ].join(' '),
    });
  }
  @Post('phone') create(
    @Param('workspaceId', ParseUUIDPipe) w: string,
    @Param('sessionId', ParseUUIDPipe) s: string,
    @CurrentUser() u: { userId: string },
  ) {
    return this.camera.create(w, s, u.userId);
  }
  @Get('phone') status(
    @Param('workspaceId', ParseUUIDPipe) w: string,
    @Param('sessionId', ParseUUIDPipe) s: string,
    @CurrentUser() u: { userId: string },
  ) {
    return this.camera.status(w, s, u.userId);
  }
  @Delete('phone') async revoke(
    @Param('workspaceId', ParseUUIDPipe) w: string,
    @Param('sessionId', ParseUUIDPipe) s: string,
    @CurrentUser() u: { userId: string },
  ) {
    const result = await this.camera.revoke(w, s, u.userId);
    await this.livekit.reconcile();
    return result;
  }
}
