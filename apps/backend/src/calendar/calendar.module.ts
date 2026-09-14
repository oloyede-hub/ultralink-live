import { Module } from '@nestjs/common';
import { PrismaModule } from '../prisma/prisma.module';
import { WorkspaceMemberModule } from '../workspace-member/workspace-member.module';
import { ClinicalCaseAuthorizationModule } from '../auth/clinical-case-authorization.module';
import { CalendarController } from './calendar.controller';
import { CalendarService } from './calendar.service';

@Module({
  imports: [
    PrismaModule,
    WorkspaceMemberModule,
    ClinicalCaseAuthorizationModule,
  ],
  controllers: [CalendarController],
  providers: [CalendarService],
})
export class CalendarModule {}
