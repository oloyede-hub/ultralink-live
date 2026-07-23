import {
  Controller,
  Delete,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  UseGuards,
} from '@nestjs/common';

import { SessionsService } from './sessions.service';

import { JwtAuthGuard } from 'src/auth/guards/jwt-auth.guard';
import { CurrentUser } from 'src/auth/decorators/current-user.decorator';
import { Role } from 'src/generated/prisma/enums';

@Controller('sessions')
@UseGuards(JwtAuthGuard)
export class SessionsController {
  constructor(private readonly sessionsService: SessionsService) {}

  @Get()
  findAll(
    @CurrentUser()
    user: {
      userId: string;
      role: Role | null;
    },
  ) {
    return this.sessionsService.findAllForUser(user.userId);
  }

  @Delete(':sessionId')
  @HttpCode(HttpStatus.OK)
  async revoke(
    @Param('sessionId') sessionId: string,
    @CurrentUser()
    user: {
      userId: string;
      role: Role | null;
    },
  ) {
    const session = await this.sessionsService.findById(sessionId);

    if (!session || session.userId !== user.userId) {
      return {
        message: 'Session not found.',
      };
    }

    await this.sessionsService.revoke(sessionId);

    return {
      message: 'Session revoked successfully.',
    };
  }

  @Delete('others')
  @HttpCode(HttpStatus.OK)
  async revokeOthers(
    @CurrentUser()
    user: {
      userId: string;
      sessionId: string;
      role: Role | null;
    },
  ) {
    await this.sessionsService.revokeAll(user.userId, user.sessionId);

    return {
      message: 'All sessions revoked successfully.',
    };
  }
}
