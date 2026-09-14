import { Module } from '@nestjs/common';
import { PrismaModule } from '../prisma/prisma.module';
import { ClinicalCaseAccessService } from './clinical-case-access.service';
import { ClinicalCaseGuard } from './guards/clinical-case.guard';

@Module({
  imports: [PrismaModule],
  providers: [ClinicalCaseAccessService, ClinicalCaseGuard],
  exports: [ClinicalCaseAccessService, ClinicalCaseGuard],
})
export class ClinicalCaseAuthorizationModule {}
