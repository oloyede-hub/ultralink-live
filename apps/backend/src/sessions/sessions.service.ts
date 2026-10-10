import { Injectable } from '@nestjs/common';
import { EventEmitter } from 'node:events';

export interface SessionRevocation {
  userId?: string;
  sessionId?: string;
  exceptSessionId?: string;
}

import { PrismaService } from 'src/prisma/prisma.service';

import { SessionWithUser } from './types/session-with-user.type';
import { CreateSessionInput } from './dto/session-response.dto';
import { Prisma, Session } from 'src/generated/prisma/client';

@Injectable()
export class SessionsService {
  private readonly revocations = new EventEmitter();
  onRevoked(listener: (event: SessionRevocation) => void) {
    this.revocations.on('revoked', listener);
    return () => {
      this.revocations.off('revoked', listener);
    };
  }
  constructor(private readonly prisma: PrismaService) {}

  create(data: CreateSessionInput): Promise<Session> {
    return this.prisma.session.create({
      data: {
        user: {
          connect: {
            id: data.userId,
          },
        },
        refreshTokenHash: data.refreshTokenHash,
        expiresAt: data.expiresAt,
        ipAddress: data.ipAddress,
        userAgent: data.userAgent,
      },
    });
  }

  findById(sessionId: string): Promise<SessionWithUser | null> {
    return this.prisma.session.findUnique({
      where: {
        id: sessionId,
      },
      include: {
        user: true,
      },
    });
  }

  findActiveById(sessionId: string): Promise<SessionWithUser | null> {
    return this.prisma.session.findFirst({
      where: {
        id: sessionId,
        revokedAt: null,
        refreshTokenHash: {
          not: null,
        },
      },
      include: {
        user: true,
      },
    });
  }

  async updateRefreshToken(
    sessionId: string,
    refreshTokenHash: string,
  ): Promise<Session> {
    const session = await this.prisma.session.findUnique({
      where: {
        id: sessionId,
      },
      select: {
        refreshTokenHash: true,
      },
    });

    return this.prisma.session.update({
      where: {
        id: sessionId,
      },
      data: {
        previousRefreshTokenHash: session?.refreshTokenHash ?? null,
        refreshTokenHash,
        lastUsedAt: new Date(),
      },
    });
  }

  touch(sessionId: string): Promise<Session> {
    return this.prisma.session.update({
      where: {
        id: sessionId,
      },
      data: {
        lastUsedAt: new Date(),
      },
    });
  }

  async revoke(sessionId: string): Promise<Session> {
    const result = await this.prisma.session.update({
      where: {
        id: sessionId,
      },
      data: {
        revokedAt: new Date(),
      },
    });
    this.revocations.emit('revoked', { sessionId });
    return result;
  }

  async revokeAll(
    userId: string,
    sessionId?: string,
  ): Promise<Prisma.BatchPayload> {
    const result = await this.prisma.session.updateMany({
      where: {
        userId,
        revokedAt: null,
        ...(sessionId ? { id: { not: sessionId } } : {}),
      },
      data: {
        revokedAt: new Date(),
      },
    });
    this.revocations.emit('revoked', { userId, exceptSessionId: sessionId });
    return result;
  }

  async revokeForUser(userId: string, sessionId: string) {
    const result = await this.prisma.session.updateMany({
      where: { id: sessionId, userId, revokedAt: null },
      data: {
        revokedAt: new Date(),
        refreshTokenHash: null,
        previousRefreshTokenHash: null,
      },
    });
    if (result.count) this.revocations.emit('revoked', { sessionId });
    return result;
  }

  findAllForUser(userId: string): Promise<Session[]> {
    return this.prisma.session.findMany({
      where: {
        userId,
        revokedAt: null,
      },
      orderBy: {
        lastUsedAt: 'desc',
      },
    });
  }

  deleteExpired(): Promise<Prisma.BatchPayload> {
    return this.prisma.session.deleteMany({
      where: {
        expiresAt: {
          lt: new Date(),
        },
      },
    });
  }
}
