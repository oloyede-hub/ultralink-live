import { Module } from '@nestjs/common';
import { PrismaModule } from '../prisma/prisma.module';
import { WorkspaceMemberModule } from '../workspace-member/workspace-member.module';
import { ClinicalCaseAuthorizationModule } from '../auth/clinical-case-authorization.module';
import { CollaborationHubController } from './collaboration-hub.controller';
import { CollaborationHubService } from './collaboration-hub.service';
@Module({
  imports: [
    PrismaModule,
    WorkspaceMemberModule,
    ClinicalCaseAuthorizationModule,
  ],
  controllers: [CollaborationHubController],
  providers: [CollaborationHubService],
})
export class CollaborationHubModule {}
