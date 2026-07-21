import { Injectable } from '@nestjs/common';
import { AuthProvider } from '../generated/prisma/client';
import type { AuthAccount, Prisma } from '../generated/prisma/client';
import { PrismaService } from '../prisma/prisma.service';

@Injectable()
export class AuthAccountsService {
  constructor(private readonly prisma: PrismaService) {}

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

  async updateRefreshToken(userId: string, hashedRefreshToken: string | null) {
    return this.prisma.authAccount.update({
      where: {
        userId_provider: {
          userId,
          provider: AuthProvider.PASSWORD,
        },
      },
      data: {
        hashedRefreshToken,
      },
    });
  }

  async updatePasswordHash(userId: string, passwordHash: string) {
    return this.prisma.authAccount.update({
      where: {
        userId_provider: {
          userId,
          provider: AuthProvider.PASSWORD,
        },
      },
      data: {
        passwordHash,
        hashedRefreshToken: null,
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
}
