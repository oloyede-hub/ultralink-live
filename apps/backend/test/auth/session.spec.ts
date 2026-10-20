import 'reflect-metadata';
import type { Server } from 'node:http';
import { Test } from '@nestjs/testing';
import request from 'supertest';
import cookieParser from 'cookie-parser';
import { UsersService } from '../../src/users/users.service';
import { ConfigService } from '@nestjs/config';
import { JwtService } from '@nestjs/jwt';
import { UnauthorizedException } from '@nestjs/common';
import { CookieService } from '../../src/auth/services/cookie-service';
import { PasswordService } from '../../src/auth/password.service';
import { TokenService } from '../../src/auth/services/token.service';
import { AuthController } from '../../src/auth/auth.controller';
import { AuthService } from '../../src/auth/auth.service';
import type express from 'express';
jest.mock('../../src/prisma/prisma.service', () => ({
  PrismaService: class {},
}));

const passwords = new PasswordService();
const tokens = new TokenService(
  new JwtService({ secret: 'session-regression-test-secret' }),
);
const payload = { sub: 'user-1', sid: 'session-1', role: null };

describe('session renewal', () => {
  jest.setTimeout(30000);
  it('compares the entire token, including differences past bcrypt byte 72', async () => {
    const prefix = 'a'.repeat(100);
    const hash = await passwords.hashRefreshToken(prefix + 'one');
    expect(await passwords.compareRefreshToken(prefix + 'one', hash)).toBe(
      true,
    );
    expect(await passwords.compareRefreshToken(prefix + 'two', hash)).toBe(
      false,
    );
  });
  it('accepts legacy hashes for migration', async () => {
    const hash = await passwords.hash('legacy');
    expect(await passwords.compareRefreshToken('legacy', hash)).toBe(true);
  });
  it('issues distinct refresh tokens even within the same second', async () => {
    const pair = await Promise.all([
      tokens.generateRefreshToken(payload),
      tokens.generateRefreshToken(payload),
    ]);
    expect(pair[0]).not.toBe(pair[1]);
  });
  it.each(['production', 'development'])(
    'sets and clears matching %s cookie attributes',
    (environment) => {
      const cookie = new CookieService(
        new ConfigService({ NODE_ENV: environment }),
      );
      const response = { cookie: jest.fn(), clearCookie: jest.fn() };
      cookie.setRefreshToken(
        response as unknown as express.Response,
        'new-token',
      );
      cookie.clearRefreshToken(response as unknown as express.Response);
      const options = {
        httpOnly: true,
        secure: environment === 'production',
        sameSite: environment === 'production' ? 'none' : 'lax',
        path: '/',
      };
      expect(response.cookie).toHaveBeenCalledWith(
        'refreshToken',
        'new-token',
        { ...options, maxAge: 604800000 },
      );
      expect(response.clearCookie).toHaveBeenCalledWith(
        'refreshToken',
        options,
      );
    },
  );
  it('restores repeatedly with rotated cookies, then rejects actual token reuse', async () => {
    const originalToken = await tokens.generateRefreshToken(payload);
    const session = {
      id: payload.sid,
      userId: payload.sub,
      user: { id: payload.sub, role: null, deletedAt: null },
      expiresAt: new Date(Date.now() + 60000),
      refreshTokenHash: await passwords.hashRefreshToken(originalToken),
      previousRefreshTokenHash: null as string | null,
    };
    const sessions = {
      findActiveById: jest.fn(() => Promise.resolve(session)),
      updateRefreshToken: jest.fn((_id: string, hash: string) => {
        session.previousRefreshTokenHash = session.refreshTokenHash;
        session.refreshTokenHash = hash;
        return Promise.resolve();
      }),
      touch: jest.fn(),
      revokeAll: jest.fn(),
    };
    const service = new AuthService(
      null!,
      null!,
      passwords,
      tokens,
      sessions as never,
      null!,
      { create: jest.fn() } as never,
    );
    const cookieService = new CookieService(
      new ConfigService({ NODE_ENV: 'production' }),
    );
    const controller = new AuthController(service, cookieService, null!);
    let cookie = originalToken;
    let previousCookie = cookie;
    const response = {
      cookie: jest.fn((_name: string, value: string) => {
        cookie = value;
      }),
    };
    for (let i = 0; i < 3; i++) {
      previousCookie = cookie;
      const result = await controller.refresh(
        { cookies: { refreshToken: cookie } } as unknown as express.Request,
        response as unknown as express.Response,
      );
      expect(result.accessToken).toBeTruthy();
      expect(result).not.toHaveProperty('refreshToken');
      expect(cookie).not.toBe(previousCookie);
    }
    expect(sessions.revokeAll).not.toHaveBeenCalled();
    await expect(service.refresh(previousCookie)).rejects.toThrow(
      'Refresh token reuse detected',
    );
    expect(sessions.revokeAll).toHaveBeenCalledWith(payload.sub);
    session.expiresAt = new Date(0);
    await expect(service.refresh(cookie)).rejects.toBeInstanceOf(
      UnauthorizedException,
    );
  });
  it('rejects a missing cookie without setting a replacement', async () => {
    const service = new AuthService(
      null!,
      null!,
      passwords,
      tokens,
      null!,
      null!,
      null!,
    );
    const cookieService = { setRefreshToken: jest.fn() };
    const controller = new AuthController(
      service,
      cookieService as never,
      null!,
    );
    await expect(
      controller.refresh(
        { cookies: {} } as express.Request,
        {} as express.Response,
      ),
    ).rejects.toBeInstanceOf(UnauthorizedException);
    expect(cookieService.setRefreshToken).not.toHaveBeenCalled();
  });
});

describe('logout', () => {
  it('clears the cookie and prevents the revoked session from refreshing', async () => {
    let revoked = false;
    const token = await tokens.generateRefreshToken(payload);
    const session = {
      id: payload.sid,
      userId: payload.sub,
      user: { id: payload.sub, deletedAt: null },
      expiresAt: new Date(Date.now() + 60000),
      refreshTokenHash: await passwords.hashRefreshToken(token),
    };
    const sessions = {
      revoke: jest.fn(() => {
        revoked = true;
        return Promise.resolve(session);
      }),
      findActiveById: jest.fn(() => Promise.resolve(revoked ? null : session)),
    };
    const service = new AuthService(
      null!,
      null!,
      passwords,
      tokens,
      sessions as never,
      null!,
      { create: jest.fn() } as never,
    );
    const controller = new AuthController(
      service,
      new CookieService(new ConfigService({ NODE_ENV: 'production' })),
      null!,
    );
    const response = { clearCookie: jest.fn() };
    await controller.logout(
      { sessionId: payload.sid },
      response as unknown as express.Response,
    );
    expect(response.clearCookie).toHaveBeenCalledWith(
      'refreshToken',
      expect.objectContaining({
        httpOnly: true,
        secure: true,
        sameSite: 'none',
        path: '/',
      }),
    );
    expect(sessions.revoke).toHaveBeenCalledWith(payload.sid);
    await expect(service.refresh(token)).rejects.toBeInstanceOf(
      UnauthorizedException,
    );
  });
});

describe('refresh HTTP contract', () => {
  it('replaces the HTTP-only cookie and excludes it from JSON', async () => {
    const refresh = jest.fn().mockResolvedValue({
      accessToken: 'access',
      refreshToken: 'rotated',
      tokenType: 'Bearer',
    });
    const module = await Test.createTestingModule({
      controllers: [AuthController],
      providers: [
        { provide: AuthService, useValue: { refresh } },
        { provide: UsersService, useValue: {} },
        {
          provide: CookieService,
          useValue: new CookieService(
            new ConfigService({ NODE_ENV: 'production' }),
          ),
        },
      ],
    }).compile();
    const app = module.createNestApplication();
    app.use(cookieParser());
    await app.init();
    try {
      const response = await request(app.getHttpServer() as Server)
        .post('/auth/refresh')
        .set('Cookie', 'refreshToken=original')
        .expect(200);
      expect(refresh).toHaveBeenCalledWith('original');
      expect(response.body).toEqual({
        accessToken: 'access',
        tokenType: 'Bearer',
      });
      expect(response.get('Set-Cookie')).toEqual(
        expect.arrayContaining([
          expect.stringContaining('refreshToken=rotated;'),
        ]),
      );
      expect(response.get('Set-Cookie')).toEqual(
        expect.arrayContaining([
          expect.stringContaining('HttpOnly; Secure; SameSite=None'),
        ]),
      );
    } finally {
      await app.close();
    }
  });
});
