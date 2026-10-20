import { randomUUID } from 'node:crypto';
import { Injectable } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';

import { Role } from 'src/generated/prisma/enums';

@Injectable()
export class TokenService {
  constructor(private readonly jwtService: JwtService) {}

  async generateAccessToken(payload: {
    sub: string;
    sid: string;
    role: Role | null;
  }): Promise<string> {
    return this.jwtService.signAsync(payload, {
      expiresIn: '15m',
    });
  }

  async generateRefreshToken(payload: {
    sub: string;
    sid: string;
    role: Role | null;
  }): Promise<string> {
    return this.jwtService.signAsync(payload, {
      expiresIn: '7d',
      jwtid: randomUUID(),
    });
  }

  async generateTokenPair(payload: {
    sub: string;
    sid: string;
    role: Role | null;
  }) {
    const [accessToken, refreshToken] = await Promise.all([
      this.generateAccessToken(payload),
      this.generateRefreshToken(payload),
    ]);

    return {
      accessToken,
      refreshToken,
      tokenType: 'Bearer',
    };
  }

  async verifyRefreshToken<T extends object = any>(
    refreshToken: string,
  ): Promise<T> {
    return this.jwtService.verifyAsync<T>(refreshToken);
  }

  async verifyAccessToken<T extends object = any>(
    accessToken: string,
  ): Promise<T> {
    return this.jwtService.verifyAsync<T>(accessToken);
  }

  getRefreshTokenExpiryDate(): Date {
    return new Date(Date.now() + 7 * 24 * 60 * 60 * 1000);
  }
}
