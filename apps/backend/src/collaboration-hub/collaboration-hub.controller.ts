import { Throttle } from '@nestjs/throttler';
import {
  Controller,
  Get,
  Param,
  ParseUUIDPipe,
  Query,
  UseGuards,
} from '@nestjs/common';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { WorkspaceGuard } from '../auth/guards/workspace.guard';
import { CurrentUser } from '../auth/decorators/current-user.decorator';
import { CollaborationHubService } from './collaboration-hub.service';
import { CollaborationHubQuery } from './collaboration-hub.dto';
@Controller('workspaces/:workspaceId/live-collaboration')
@UseGuards(JwtAuthGuard, WorkspaceGuard)
export class CollaborationHubController {
  constructor(private readonly service: CollaborationHubService) {}
  // Four independent sections refresh every 15 seconds.
  @Throttle({ default: { limit: 120, ttl: 60_000 } })
  @Get()
  list(
    @Param('workspaceId', ParseUUIDPipe) workspaceId: string,
    @CurrentUser() user: { userId: string },
    @Query() query: CollaborationHubQuery,
  ) {
    return this.service.list(workspaceId, user.userId, query);
  }
}
