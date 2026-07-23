/* eslint-disable @typescript-eslint/no-unsafe-member-access */
/* eslint-disable @typescript-eslint/no-unsafe-assignment */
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
import { AuditAction, Role } from 'src/generated/prisma/enums';
import { AuditService } from 'src/audit/audit.service';

@Controller('sessions')
@UseGuards(JwtAuthGuard)
export class SessionsController {
  constructor(
    private readonly sessionsService: SessionsService,
    private readonly auditService: AuditService,
  ) {}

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
    await this.auditService.create({
      action: AuditAction.SESSION_REVOKED,
      userId: session.userId,
    });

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
