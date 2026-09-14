import { ClinicalCaseAuthorizationModule } from '../auth/clinical-case-authorization.module';
import { Module } from '@nestjs/common';
import { PrismaModule } from '../prisma/prisma.module';
import { RealtimeModule } from '../realtime/realtime.module';
import { WorkspaceMemberModule } from '../workspace-member/workspace-member.module';
import { CollaborationController } from './collaboration.controller';
import { CollaborationService } from './collaboration.service';
import { CollaborationReminderService } from './collaboration-reminder.service';
@Module({
  imports: [
    ClinicalCaseAuthorizationModule,
    PrismaModule,
    RealtimeModule,
    WorkspaceMemberModule,
  ],
  controllers: [CollaborationController],
  providers: [CollaborationService, CollaborationReminderService],
})
export class CollaborationModule {}
