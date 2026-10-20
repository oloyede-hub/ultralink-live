import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { Response } from 'express';

@Injectable()
export class CookieService {
  constructor(private readonly configService: ConfigService) {}

  private options() {
    // Cross-site HTTPS deployments need None; local HTTP development uses Lax.
    const secure = this.configService.get('NODE_ENV') === 'production';
    return {
      httpOnly: true,
      secure,
      sameSite: secure ? ('none' as const) : ('lax' as const),
      path: '/',
    };
  }

  setRefreshToken(response: Response, refreshToken: string): void {
    response.cookie('refreshToken', refreshToken, {
      ...this.options(),
      maxAge: 7 * 24 * 60 * 60 * 1000,
    });
  }

  clearRefreshToken(response: Response): void {
    response.clearCookie('refreshToken', {
      ...this.options(),
    });
  }
}
