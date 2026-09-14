import { ClinicalCaseAuthorizationModule } from '../auth/clinical-case-authorization.module';
import { Module } from '@nestjs/common';
import { PrismaModule } from '../prisma/prisma.module';
import { WorkspaceMemberModule } from '../workspace-member/workspace-member.module';
import { ClinicalCaseController } from './clinical-case.controller';
import { ClinicalCaseService } from './clinical-case.service';
import { CaseUploadCleanupInterceptor } from './clinical-case-upload';
import { CaseListService } from './case-list.service';

import { CaseAssignmentController } from './case-assignment.controller';
import { CaseAssignmentService } from './case-assignment.service';
import { CaseDiscussionService } from './case-discussion.service';
import { RealtimeModule } from '../realtime/realtime.module';

@Module({
  imports: [
    ClinicalCaseAuthorizationModule,
    PrismaModule,
    WorkspaceMemberModule,
    RealtimeModule,
  ],
  controllers: [ClinicalCaseController, CaseAssignmentController],
  providers: [
    CaseAssignmentService,
    CaseDiscussionService,
    ClinicalCaseService,
    CaseListService,

    CaseUploadCleanupInterceptor,
  ],
})
export class ClinicalCaseModule {}
