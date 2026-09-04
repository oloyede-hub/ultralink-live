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
    UsersModule,
    WorkspaceMemberModule,
    MailModule,
    NotificationModule,
  ],
  controllers: [WorkspaceController, InvitationController],
  providers: [WorkspaceService, InvitationService, WorkspaceGuard],
  exports: [WorkspaceService],
})
export class WorkspaceModule {}
