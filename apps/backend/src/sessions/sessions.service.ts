import { Injectable } from '@nestjs/common';

import { PrismaService } from 'src/prisma/prisma.service';

import { SessionWithUser } from './types/session-with-user.type';
import { CreateSessionInput } from './dto/session-response.dto';
import { Prisma, Session } from 'src/generated/prisma/client';

@Injectable()
export class SessionsService {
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

  updateRefreshToken(
    sessionId: string,
    refreshTokenHash: string,
  ): Promise<Session> {
    return this.prisma.session.update({
      where: {
        id: sessionId,
      },
      data: {
        refreshTokenHash,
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

  revoke(sessionId: string): Promise<Session> {
    return this.prisma.session.update({
      where: {
        id: sessionId,
      },
      data: {
        revokedAt: new Date(),
      },
    });
  }

  revokeAll(userId: string, sessionId?: string): Promise<Prisma.BatchPayload> {
    return this.prisma.session.updateMany({
      where: {
        userId,
        revokedAt: null,
        ...(sessionId ? { id: { not: sessionId } } : {}),
      },
      data: {
        revokedAt: new Date(),
      },
    });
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
