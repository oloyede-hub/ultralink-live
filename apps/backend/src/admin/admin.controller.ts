import {
  Controller,
  Get,
  Param,
  ParseUUIDPipe,
  Query,
  UseGuards,
} from '@nestjs/common';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { RolesGuard } from '../auth/guards/roles.guard';
import { Roles } from '../auth/decorators/roles.decorator';
import { Role } from '../generated/prisma/enums';
import { AdminService } from './admin.service';
import { AdminHealthService } from './admin-health.service';
import { AdminRangeQuery, AdminListQuery } from './admin.dto';
@Controller('admin')
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles(Role.SUPER_ADMIN)
export class AdminController {
  constructor(
    private readonly admin: AdminService,
    private readonly health: AdminHealthService,
  ) {}
  @Get('dashboard') dashboard(@Query() query: AdminRangeQuery) {
    return this.admin.dashboard(query);
  }
  @Get('workspaces') workspaces(@Query() query: AdminListQuery) {
    return this.admin.workspaces(query);
  }
  @Get('workspaces/:id') workspace(@Param('id', ParseUUIDPipe) id: string) {
    return this.admin.workspace(id);
  }
  @Get('audit-logs') audit(@Query() query: AdminListQuery) {
    return this.admin.audit(query);
  }
  @Get('system-health') systemHealth() {
    return this.health.health();
  }
}
@Controller('health')
export class HealthController {
  @Get() liveness() {
    return { status: 'ok' };
  }
}
