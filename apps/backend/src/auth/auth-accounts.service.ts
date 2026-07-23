/* eslint-disable @typescript-eslint/no-unsafe-member-access */
/* eslint-disable @typescript-eslint/no-unsafe-assignment */
import { Injectable } from '@nestjs/common';
import { AuditAction, AuthProvider } from '../generated/prisma/client';
import type { AuthAccount, Prisma } from '../generated/prisma/client';
import { PrismaService } from '../prisma/prisma.service';
import { AuditService } from 'src/audit/audit.service';

@Injectable()
export class AuthAccountsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly auditService: AuditService,
  ) {}

  async create(data: Prisma.AuthAccountCreateInput): Promise<AuthAccount> {
    return this.prisma.authAccount.create({
      data,
    });
  }

  async createPasswordAccount(
    userId: string,
    passwordHash: string,
  ): Promise<AuthAccount> {
    return this.create({
      provider: AuthProvider.PASSWORD,
      passwordHash,
      user: {
        connect: {
          id: userId,
        },
      },
    });
  }

  async findByProvider(
    userId: string,
    provider: AuthProvider,
  ): Promise<AuthAccount | null> {
    return this.prisma.authAccount.findUnique({
      where: {
        userId_provider: {
          userId,
          provider,
        },
      },
    });
  }

  async findPasswordAccountByUserId(
    userId: string,
  ): Promise<AuthAccount | null> {
    return this.findByProvider(userId, AuthProvider.PASSWORD);
  }

  async findByProviderAccountId(
    provider: AuthProvider,
    providerAccountId: string,
  ): Promise<AuthAccount | null> {
    return this.prisma.authAccount.findFirst({
      where: {
        provider,
        providerAccountId,
      },
    });
  }

  async update(
    id: string,
    data: Prisma.AuthAccountUpdateInput,
  ): Promise<AuthAccount> {
    return this.prisma.authAccount.update({
      where: {
        id,
      },
      data,
    });
  }

  async delete(id: string): Promise<AuthAccount> {
    return this.prisma.authAccount.delete({
      where: {
        id,
      },
    });
  }
  async updatePasswordHash(
    userId: string,
    passwordHash: string,
  ): Promise<AuthAccount> {
    return this.prisma.authAccount.update({
      where: {
        userId_provider: {
          userId,
          provider: AuthProvider.PASSWORD,
        },
      },
      data: {
        passwordHash,
      },
    });
  }

  async updatePasswordResetToken(
    userId: string,
    token: string,
    expiresAt: Date,
  ) {
    return this.prisma.authAccount.update({
      where: {
        userId_provider: {
          userId,
          provider: AuthProvider.PASSWORD,
        },
      },
      data: {
        passwordResetToken: token,
        passwordResetExpiresAt: expiresAt,
      },
    });
  }

  findByPasswordResetToken(token: string) {
    return this.prisma.authAccount.findFirst({
      where: {
        passwordResetToken: token,
      },
      include: {
        user: true,
      },
    });
  }

  findGoogleAccount(providerAccountId: string) {
    return this.prisma.authAccount.findFirst({
      where: {
        provider: AuthProvider.GOOGLE,
        providerAccountId,
      },
      include: {
        user: true,
      },
    });
  }
  incrementFailedLoginAttempts(id: string) {
    return this.prisma.authAccount.update({
      where: {
        id,
      },
      data: {
        failedLoginAttempts: {
          increment: 1,
        },
      },
    });
  }

  resetFailedLoginAttempts(id: string) {
    return this.prisma.authAccount.update({
      where: {
        id,
      },
      data: {
        failedLoginAttempts: 0,
        lockedUntil: null,
      },
    });
  }

  async lockAccount(id: string, userId: string, lockedUntil: Date) {
    await this.auditService.create({
      action: AuditAction.ACCOUNT_LOCKED,
      userId: userId,
    });
    return this.prisma.authAccount.update({
      where: {
        id,
      },
      data: {
        lockedUntil,
      },
    });
  }
}
