import { Module } from '@nestjs/common';
import { PrismaModule } from '../prisma/prisma.module';
import { RealtimeModule } from '../realtime/realtime.module';
import { WorkspaceMemberModule } from '../workspace-member/workspace-member.module';
import { WorkspaceMessageController } from './workspace-message.controller';
import { WorkspaceMessageService } from './workspace-message.service';

@Module({
  imports: [PrismaModule, RealtimeModule, WorkspaceMemberModule],
  controllers: [WorkspaceMessageController],
  providers: [WorkspaceMessageService],
})
export class WorkspaceMessageModule {}
