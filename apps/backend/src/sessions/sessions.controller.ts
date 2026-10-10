import {
  BadRequestException,
  Controller,
  Delete,
  Get,
  NotFoundException,
  Param,
  ParseUUIDPipe,
  UseGuards,
} from '@nestjs/common';
import { CurrentUser } from 'src/auth/decorators/current-user.decorator';
import { JwtAuthGuard } from 'src/auth/guards/jwt-auth.guard';
import { PrismaService } from 'src/prisma/prisma.service';
import { SessionsService } from './sessions.service';

@Controller('sessions')
@UseGuards(JwtAuthGuard)
export class SessionsController {
  constructor(
    private readonly prisma: PrismaService,
    private readonly sessions: SessionsService,
  ) {}

  @Get()
  async list(@CurrentUser() user: { userId: string; sessionId: string }) {
    const sessions = await this.prisma.session.findMany({
      where: {
        userId: user.userId,
        revokedAt: null,
        refreshTokenHash: { not: null },
        expiresAt: { gt: new Date() },
      },
      select: {
        id: true,
        userAgent: true,
        createdAt: true,
        lastUsedAt: true,
        expiresAt: true,
      },
      orderBy: { lastUsedAt: 'desc' },
      take: 50,
    });
    return sessions.map((session) => ({
      ...session,
      userAgent: session.userAgent?.slice(0, 200) ?? null,
      current: session.id === user.sessionId,
    }));
  }

  @Delete(':id')
  async revoke(
    @CurrentUser() user: { userId: string; sessionId: string },
    @Param('id', ParseUUIDPipe) id: string,
  ) {
    if (id === user.sessionId)
      throw new BadRequestException(
        'Use Sign out to end your current session.',
      );
    const result = await this.sessions.revokeForUser(user.userId, id);
    if (!result.count) throw new NotFoundException('Session not found.');
    return { message: 'Session revoked.' };
  }
}
