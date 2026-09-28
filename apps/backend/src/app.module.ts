import { AdminModule } from './admin/admin.module';
import { CollaborationHubModule } from './collaboration-hub/collaboration-hub.module';
import { CollaborationModule } from './collaboration/collaboration.module';
import { CalendarModule } from './calendar/calendar.module';
import { LiveExpertModule } from './live-expert/live-expert.module';
import { ClinicalCaseModule } from './clinical-case/clinical-case.module';
import { Module } from '@nestjs/common';
import { AuthModule } from './auth/auth.module';
import { UsersModule } from './users/users.module';
import { ExpertsModule } from './experts/experts.module';
import { OperatorsModule } from './operators/operators.module';
import { PrismaModule } from './prisma/prisma.module';
import { ConfigModule } from '@nestjs/config';
import { join } from 'node:path';
import { SecurityModule } from './security/security.module';
import { AuditModule } from './audit/audit.module';
import { WorkspaceModule } from './workspace/workspace.module';
import { ProfileModule } from './profile';
import { RealtimeModule } from './realtime/realtime.module';
import { WorkspaceMessageModule } from './workspace-message/workspace-message.module';
import { StorageModule } from './storage/storage.module';

@Module({
  imports: [
    AdminModule,
    StorageModule,
    PrismaModule,
    SecurityModule,
    AuthModule,
    AuditModule,
    UsersModule,
    ProfileModule,
    ExpertsModule,
    OperatorsModule,
    ConfigModule.forRoot({
      isGlobal: true,
      envFilePath: join(
        process.cwd(),
        '..',
        '..',
        `.env.${process.env.NODE_ENV || 'development'}`,
      ),
    }),
    WorkspaceModule,
    RealtimeModule,
    WorkspaceMessageModule,
    ClinicalCaseModule,
    LiveExpertModule,
    CollaborationModule,
    CalendarModule,
    CollaborationHubModule,
  ],
})
export class AppModule {}
