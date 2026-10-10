import { ManagerDashboardService } from './manager-dashboard.service';
import { OperatorDashboardService } from './operator-dashboard.service';
import { ExpertDashboardService } from './expert-dashboard.service';
import { ClinicalCaseAuthorizationModule } from '../auth/clinical-case-authorization.module';
import { OwnerDashboardService } from './owner-dashboard.service';
import { AnalyticsService } from './analytics.service';
import { Module } from '@nestjs/common';
import { WorkspaceService } from './workspace.service';
import { WorkspaceController } from './workspace.controller';
import { PrismaModule } from '../prisma/prisma.module';
import { UsersModule } from 'src/users/users.module';
import { InvitationController } from './invitation.controller';
import { InvitationService } from './invitation.service';
import { WorkspaceMemberModule } from 'src/workspace-member/workspace-member.module';
import { WorkspaceGuard } from 'src/auth/guards/workspace.guard';
import { MailModule } from 'src/mail/mail.module';
import { NotificationModule } from 'src/notifications/notification.module';

@Module({
  imports: [
    PrismaModule,
    ClinicalCaseAuthorizationModule,
    UsersModule,
    WorkspaceMemberModule,
    MailModule,
    NotificationModule,
  ],
  controllers: [WorkspaceController, InvitationController],
  providers: [
    WorkspaceService,
    InvitationService,
    WorkspaceGuard,
    OwnerDashboardService,
    AnalyticsService,
    ExpertDashboardService,
    OperatorDashboardService,
    ManagerDashboardService,
  ],
  exports: [WorkspaceService],
})
export class WorkspaceModule {}
