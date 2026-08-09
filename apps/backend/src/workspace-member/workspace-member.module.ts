// workspace-member.module.ts

import { Module } from '@nestjs/common';
import { WorkspaceMemberController } from './workspace-member.controller';
import { WorkspaceMemberService } from './workspace-member.service';
import { PrismaModule } from 'src/prisma/prisma.module';
import { WorkspaceGuard } from 'src/auth/guards/workspace.guard';

@Module({
  imports: [PrismaModule],
  controllers: [WorkspaceMemberController],
  providers: [WorkspaceMemberService, WorkspaceGuard],
  exports: [WorkspaceMemberService],
})
export class WorkspaceMemberModule {}
