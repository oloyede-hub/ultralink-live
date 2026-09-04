import {
  Controller,
  Delete,
  Get,
  Param,
  Patch,
  UseGuards,
} from '@nestjs/common';

import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { CurrentUser } from '../auth/decorators/current-user.decorator';
import { Role } from 'src/generated/prisma/enums';
import { NotificationService } from './notification.service';

@Controller('notifications')
@UseGuards(JwtAuthGuard)
export class NotificationController {
  constructor(private readonly notificationService: NotificationService) {}

  @Get()
  getAll(
    @CurrentUser()
    user: {
      userId: string;
      sessionId: string;
      role: Role | null;
    },
  ) {
    return this.notificationService.getNotifications(user.userId);
  }

  @Patch(':id/read')
  markAsRead(
    @CurrentUser()
    user: { userId: string; sessionId: string; role: Role | null },
    @Param('id') id: string,
  ) {
    return this.notificationService.markAsRead(user.userId, id);
  }

  @Patch('read-all')
  markAllAsRead(
    @CurrentUser()
    user: {
      userId: string;
      sessionId: string;
      role: Role | null;
    },
  ) {
    return this.notificationService.markAllAsRead(user.userId);
  }

  @Delete()
  clearAll(
    @CurrentUser()
    user: {
      userId: string;
      sessionId: string;
      role: Role | null;
    },
  ) {
    return this.notificationService.clearAll(user.userId);
  }
}
