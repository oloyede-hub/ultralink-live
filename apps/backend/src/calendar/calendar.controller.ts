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
import { CalendarQueryDto } from './calendar.dto';
import { CalendarService } from './calendar.service';

@Controller('workspaces/:workspaceId/calendar')
@UseGuards(JwtAuthGuard, WorkspaceGuard)
export class CalendarController {
  constructor(private readonly service: CalendarService) {}

  @Get()
  list(
    @Param('workspaceId', ParseUUIDPipe) workspaceId: string,
    @CurrentUser() user: { userId: string },
    @Query() query: CalendarQueryDto,
  ) {
    return this.service.list(workspaceId, user.userId, query);
  }
}
