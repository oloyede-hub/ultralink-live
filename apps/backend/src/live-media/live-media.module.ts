import { LiveKitService } from './livekit.service';
import { LiveCaptureService } from './live-capture.service';
import { LiveCaptureController } from './live-capture.controller';
import { LiveCameraService } from './live-camera.service';
import {
  LiveCameraController,
  LiveMediaController,
} from './live-media.controller';
import { WorkspaceMemberModule } from '../workspace-member/workspace-member.module';
import { Module } from '@nestjs/common';
import { PrismaModule } from '../prisma/prisma.module';
import { ClinicalCaseAuthorizationModule } from '../auth/clinical-case-authorization.module';
import { LiveMediaAccessService } from './live-media-access.service';
import { LiveMediaService } from './live-media.service';
@Module({
  imports: [
    PrismaModule,
    ClinicalCaseAuthorizationModule,
    WorkspaceMemberModule,
  ],
  controllers: [
    LiveCameraController,
    LiveMediaController,
    LiveCaptureController,
  ],
  providers: [
    LiveKitService,
    LiveMediaAccessService,
    LiveMediaService,
    LiveCameraService,
    LiveCaptureService,
  ],
  exports: [
    LiveMediaAccessService,
    LiveMediaService,
    LiveCameraService,
    LiveKitService,
  ],
})
export class LiveMediaModule {}
