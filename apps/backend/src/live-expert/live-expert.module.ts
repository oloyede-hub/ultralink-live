import { LiveMediaModule } from '../live-media/live-media.module';
import { ClinicalCaseAuthorizationModule } from '../auth/clinical-case-authorization.module';
import { Module } from '@nestjs/common';
import { PrismaModule } from '../prisma/prisma.module';
import { WorkspaceMemberModule } from '../workspace-member/workspace-member.module';
import { RealtimeModule } from '../realtime/realtime.module';
import { LiveExpertController } from './live-expert.controller';
import { LiveExpertService } from './live-expert.service';
import { LiveRoomService } from './live-room.service';

@Module({
  imports: [
    LiveMediaModule,
    ClinicalCaseAuthorizationModule,
    PrismaModule,
    WorkspaceMemberModule,
    RealtimeModule,
  ],
  controllers: [LiveExpertController],
  providers: [LiveExpertService, LiveRoomService],
})
export class LiveExpertModule {}
