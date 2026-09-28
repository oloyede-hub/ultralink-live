import { Module } from '@nestjs/common';
import { PrismaModule } from '../prisma/prisma.module';
import { LiveMediaModule } from '../live-media/live-media.module';
import { RealtimeModule } from '../realtime/realtime.module';
import { StorageModule } from '../storage/storage.module';
import { AdminController, HealthController } from './admin.controller';
import { AdminService } from './admin.service';
import { AdminHealthService } from './admin-health.service';
@Module({
  imports: [PrismaModule, LiveMediaModule, RealtimeModule, StorageModule],
  controllers: [AdminController, HealthController],
  providers: [AdminService, AdminHealthService],
})
export class AdminModule {}
