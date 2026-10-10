import 'reflect-metadata';
import {
  BadRequestException,
  NotFoundException,
  UnauthorizedException,
  ValidationPipe,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { ProfileService } from './profile.service';
import { CompleteProfileDto } from './dto/complete-profile.dto';
import { UpdatePreferencesDto } from './dto/update-preferences.dto';
import { validateAvatar, AVATAR_MAX_BYTES } from './avatar-validation';
import { SessionsController } from 'src/sessions/sessions.controller';
import { JwtStrategy } from 'src/auth/strategies/jwt.strategy';
import { AuthService } from 'src/auth/auth.service';
import { InvitationService } from 'src/workspace/invitation.service';
import type { PrismaService } from 'src/prisma/prisma.service';
import type { StorageService } from 'src/storage/storage.service';
import { SessionsService } from 'src/sessions/sessions.service';
import type { JwtPayload } from 'src/auth/types/jwt-payload.type';
jest.mock('src/prisma/prisma.service', () => ({ PrismaService: class {} }));
jest.mock('src/storage/storage.service', () => ({ StorageService: class {} }));
jest.mock('src/users/users.service', () => ({ UsersService: class {} }));
jest.mock('src/mail/mail.service', () => ({ MailService: class {} }));
jest.mock('src/notifications/notification.service', () => ({
  NotificationService: class {},
}));

describe('Authenticated profile', () => {
  const row = {
    id: 'self',
    firstName: 'Test',
    lastName: 'User',
    email: 'test@example.invalid',
    avatarUrl: null,
    bio: null,
    authAccounts: [{ provider: 'PASSWORD' }],
    auditLogs: [{ createdAt: new Date('2026-10-10T10:00:00Z') }],
  };
  const prisma = {
    user: { findUnique: jest.fn(), update: jest.fn() },
    workspaceMember: { findMany: jest.fn() },
  };
  const storage = { uploadAvatar: jest.fn(), removeAvatar: jest.fn() };
  const service = new ProfileService(
    prisma as unknown as PrismaService,
    storage as unknown as StorageService,
  );
  beforeEach(() => {
    jest.clearAllMocks();
    prisma.user.findUnique.mockResolvedValue(row);
    prisma.user.update.mockResolvedValue(row);
    storage.removeAvatar.mockResolvedValue(undefined);
  });
  it('selects only safe current-user fields and handles missing optional details', async () => {
    const result = await service.getProfile('self');
    expect(prisma.user.findUnique).toHaveBeenCalledWith(
      expect.objectContaining({ where: { id: 'self', deletedAt: null } }),
    );
    expect(result).toMatchObject({
      id: 'self',
      bio: null,
      hasPassword: true,
      lastLoginAt: row.auditLogs[0].createdAt,
    });
    expect(result).not.toHaveProperty('authAccounts');
    expect(result).not.toHaveProperty('auditLogs');
    const profileCalls = prisma.user.findUnique.mock
      .calls as unknown as unknown[][];
    const select = profileCalls[0][0] as {
      select: object;
    };
    expect(select.select).not.toHaveProperty('emailVerificationToken');
    expect(select.select).not.toHaveProperty('sessions');
  });
  it('rejects missing or soft-deleted users', async () => {
    prisma.user.findUnique.mockResolvedValue(null);
    await expect(service.getProfile('missing')).rejects.toBeInstanceOf(
      NotFoundException,
    );
  });
  it('allowlists fields even when called with hostile input and preserves omitted values', async () => {
    await service.completeProfile('self', {
      firstName: 'Updated',
      role: 'SUPER_ADMIN',
      email: 'other@example.invalid',
      userId: 'other',
      avatarUrl: 'blob:fake',
    } as CompleteProfileDto);
    const updateCalls = prisma.user.update.mock.calls as unknown as unknown[][];
    const args = updateCalls[0][0] as {
      where: object;
      data: object;
    };
    expect(args.where).toEqual({ id: 'self', deletedAt: null });
    expect(args.data).toMatchObject({ firstName: 'Updated', bio: undefined });
    for (const key of ['role', 'email', 'userId', 'avatarUrl', 'emailVerified'])
      expect(args.data).not.toHaveProperty(key);
  });
  it('persists preferences scoped to the authenticated user', async () => {
    await service.updatePreferences('self', {
      darkMode: true,
      emailNotifications: false,
      timezone: 'Africa/Lagos',
    });
    expect(prisma.user.update).toHaveBeenCalledWith(
      expect.objectContaining({
        where: { id: 'self', deletedAt: null },
        data: {
          darkMode: true,
          emailNotifications: false,
          desktopNotifications: undefined,
          timezone: 'Africa/Lagos',
        },
      }),
    );
    await expect(
      service.updatePreferences('self', { timezone: 'Fake/Zone' }),
    ).rejects.toBeInstanceOf(BadRequestException);
  });
  it('returns actual memberships without pending invitations or other users', async () => {
    prisma.workspaceMember.findMany.mockResolvedValue([
      {
        id: 'membership',
        role: 'EXPERT',
        joinedAt: new Date(),
        workspace: { id: 'workspace', ownerId: 'other' },
      },
    ]);
    const result = await service.memberships('self');
    expect(result[0].role).toBe('EXPERT');
    expect(prisma.workspaceMember.findMany).toHaveBeenCalledWith(
      expect.objectContaining({ where: { userId: 'self' } }),
    );
  });
  it('persists provider URL after upload and cleans up the old image', async () => {
    const file = {
      buffer: Buffer.from([255, 216, 255, 0]),
      size: 4,
      mimetype: 'image/jpeg',
    };
    storage.uploadAvatar.mockResolvedValue(
      'https://storage.example/avatars/self/new.jpg',
    );
    await service.updateAvatar('self', file);
    expect(prisma.user.update).toHaveBeenCalledWith(
      expect.objectContaining({
        data: { avatarUrl: 'https://storage.example/avatars/self/new.jpg' },
      }),
    );
    expect(storage.removeAvatar).toHaveBeenCalledWith('self', null);
  });
  it('does not overwrite an avatar if provider upload fails', async () => {
    storage.uploadAvatar.mockRejectedValue(new Error('storage unavailable'));
    await expect(
      service.updateAvatar('self', {
        buffer: Buffer.from([255, 216, 255, 0]),
        size: 4,
        mimetype: 'image/jpeg',
      }),
    ).rejects.toThrow('Photo storage is unavailable');
    expect(prisma.user.update).not.toHaveBeenCalled();
  });
  it('removes the saved reference with a user-scoped update', async () => {
    await service.removeAvatar('self');
    expect(prisma.user.update).toHaveBeenCalledWith(
      expect.objectContaining({
        where: { id: 'self', deletedAt: null },
        data: { avatarUrl: null },
      }),
    );
  });
});

describe('Profile validation', () => {
  const pipe = new ValidationPipe({
    whitelist: true,
    forbidNonWhitelisted: true,
    transform: true,
  });
  it.each([
    { email: 'new@example.invalid' },
    { userId: 'other' },
    { role: 'OWNER' },
    { avatarUrl: 'blob:fake' },
    { firstName: '   ' },
    { bio: 'a'.repeat(501) },
    { phoneNumber: 'invalid' },
    { yearsExperience: -1 },
    { yearsExperience: 2.5 },
  ])('rejects invalid profile data %p', async (value) => {
    await expect(
      pipe.transform(value, { type: 'body', metatype: CompleteProfileDto }),
    ).rejects.toBeInstanceOf(BadRequestException);
  });
  it('accepts blank optional fields and explicit experience removal', async () => {
    await expect(
      pipe.transform(
        { location: '', bio: '', yearsExperience: null },
        { type: 'body', metatype: CompleteProfileDto },
      ),
    ).resolves.toMatchObject({ bio: '', yearsExperience: null });
  });
  it('rejects unsupported preference fields', async () => {
    await expect(
      pipe.transform(
        { language: 'French', darkMode: true },
        { type: 'body', metatype: UpdatePreferencesDto },
      ),
    ).rejects.toBeInstanceOf(BadRequestException);
  });
  it.each([
    undefined,
    { buffer: Buffer.from('<svg>'), size: 5, mimetype: 'image/png' },
    {
      buffer: Buffer.from([255, 216, 255, 0]),
      size: AVATAR_MAX_BYTES + 1,
      mimetype: 'image/jpeg',
    },
    {
      buffer: Buffer.from([255, 216, 255, 0]),
      size: 4,
      mimetype: 'image/svg+xml',
    },
  ])('rejects missing, oversized or spoofed photos', (file) => {
    expect(() => validateAvatar(file)).toThrow(BadRequestException);
  });
  it.each([
    {
      buffer: Buffer.from([255, 216, 255, 0]),
      size: 4,
      mimetype: 'image/jpeg',
    },
    {
      buffer: Buffer.from([137, 80, 78, 71, 13, 10, 26, 10, 0]),
      size: 9,
      mimetype: 'image/png',
    },
    {
      buffer: Buffer.from('RIFF0000WEBPVP8X0000'),
      size: 20,
      mimetype: 'image/webp',
    },
  ])('accepts supported image signatures', (file) => {
    expect(validateAvatar(file)).toBe(file);
  });
});

describe('Session ownership and revocation', () => {
  const prisma = { session: { findMany: jest.fn(), updateMany: jest.fn() } };
  const controller = new SessionsController(
    prisma as unknown as PrismaService,
    new SessionsService(prisma as unknown as PrismaService),
  );
  it('lists only unexpired own sessions using a safe projection', async () => {
    prisma.session.findMany.mockResolvedValue([
      { id: 'current', userAgent: 'Browser' },
    ]);
    expect(
      await controller.list({ userId: 'self', sessionId: 'current' }),
    ).toEqual([{ id: 'current', userAgent: 'Browser', current: true }]);
    const sessionCalls = prisma.session.findMany.mock
      .calls as unknown as unknown[][];
    const args = sessionCalls[0][0] as {
      where: { userId: string };
      select: object;
    };
    expect(args.where.userId).toBe('self');
    expect(args.select).not.toHaveProperty('refreshTokenHash');
    expect(args.select).not.toHaveProperty('ipAddress');
  });
  it('cannot revoke another user’s session', async () => {
    prisma.session.updateMany.mockResolvedValue({ count: 0 });
    await expect(
      controller.revoke({ userId: 'self', sessionId: 'current' }, 'foreign'),
    ).rejects.toBeInstanceOf(NotFoundException);
    expect(prisma.session.updateMany).toHaveBeenCalledWith(
      expect.objectContaining({
        where: { id: 'foreign', userId: 'self', revokedAt: null },
      }),
    );
  });
  it('uses sign out for the current session', async () => {
    await expect(
      controller.revoke({ userId: 'self', sessionId: 'current' }, 'current'),
    ).rejects.toBeInstanceOf(BadRequestException);
  });
  it('rejects revoked, expired or foreign session JWTs', async () => {
    const findActiveById = jest.fn();
    const strategy = new JwtStrategy(
      new ConfigService({ JWT_SECRET: 'test-only-key' }),
      { findActiveById } as unknown as SessionsService,
    );
    const payload = { sub: 'self', sid: 'session', role: 'USER' } as JwtPayload;
    for (const session of [
      null,
      { userId: 'other', expiresAt: new Date(Date.now() + 60000), user: {} },
      { userId: 'self', expiresAt: new Date(0), user: {} },
      {
        userId: 'self',
        expiresAt: new Date(Date.now() + 60000),
        user: { deletedAt: new Date() },
      },
    ]) {
      findActiveById.mockResolvedValue(session);
      await expect(strategy.validate(payload)).rejects.toBeInstanceOf(
        UnauthorizedException,
      );
    }
    findActiveById.mockResolvedValue({
      userId: 'self',
      expiresAt: new Date(Date.now() + 60000),
      user: { role: 'USER', deletedAt: null },
    });
    await expect(strategy.validate(payload)).resolves.toEqual({
      userId: 'self',
      sessionId: 'session',
      role: 'USER',
    });
  });
});

describe('Password change', () => {
  const usersService = { findByIdWithAuth: jest.fn() },
    passwordService = { compare: jest.fn(), hash: jest.fn() },
    authAccountsService = { updatePasswordHash: jest.fn() },
    sessionsService = { revokeAll: jest.fn() },
    auditService = { create: jest.fn() };
  const dependencies = [
    usersService,
    authAccountsService,
    passwordService,
    {},
    sessionsService,
    {},
    auditService,
  ] as unknown as ConstructorParameters<typeof AuthService>;
  const service = new AuthService(...dependencies);
  beforeEach(() => {
    jest.clearAllMocks();
    usersService.findByIdWithAuth.mockResolvedValue({
      authAccounts: [{ provider: 'PASSWORD', passwordHash: 'old-hash' }],
    });
  });
  it('rejects an incorrect current password before hashing or revocation', async () => {
    passwordService.compare.mockResolvedValue(false);
    await expect(
      service.changePassword(
        'self',
        { currentPassword: 'Wrong123!', newPassword: 'NewPassword123!' },
        'current',
      ),
    ).rejects.toBeInstanceOf(UnauthorizedException);
    expect(passwordService.hash).not.toHaveBeenCalled();
    expect(sessionsService.revokeAll).not.toHaveBeenCalled();
  });
  it('hashes the new password and revokes other sessions only', async () => {
    passwordService.compare.mockResolvedValue(true);
    passwordService.hash.mockResolvedValue('new-hash');
    await service.changePassword(
      'self',
      { currentPassword: 'OldPassword123!', newPassword: 'NewPassword123!' },
      'current',
    );
    expect(authAccountsService.updatePasswordHash).toHaveBeenCalledWith(
      'self',
      'new-hash',
    );
    expect(sessionsService.revokeAll).toHaveBeenCalledWith('self', 'current');
  });
  it('does not create a password for an external-provider account', async () => {
    usersService.findByIdWithAuth.mockResolvedValue({
      authAccounts: [{ provider: 'GOOGLE' }],
    });
    await expect(
      service.changePassword('self', {
        currentPassword: 'Unused123!',
        newPassword: 'NewPassword123!',
      }),
    ).rejects.toBeInstanceOf(UnauthorizedException);
  });
});

describe('Notification delivery preferences', () => {
  it.each([true, false])(
    'respects invitation email preference %s and keeps the inbox enabled',
    async (enabled) => {
      const prisma = {
        workspace: {
          findUnique: jest.fn().mockResolvedValue({
            id: 'workspace',
            ownerId: 'inviter',
            name: 'Test workspace',
          }),
        },
        workspaceMember: {
          findFirst: jest
            .fn()
            .mockImplementation((args: { where: { userId: string } }) =>
              Promise.resolve(
                args.where.userId === 'inviter' ? { role: 'OWNER' } : null,
              ),
            ),
        },
        workspaceInvitation: {
          findFirst: jest.fn().mockResolvedValue(null),
          create: jest.fn().mockResolvedValue({ id: 'invitation' }),
        },
        user: {
          findUnique: jest
            .fn()
            .mockImplementation((args: { where: { email?: string } }) =>
              Promise.resolve(
                args.where.email
                  ? { id: 'invitee', emailNotifications: enabled }
                  : { firstName: 'Test', lastName: 'Inviter' },
              ),
            ),
        },
      };
      const mail = { send: jest.fn() },
        notifications = { createNotification: jest.fn() };
      const dependencies = [
        prisma,
        mail,
        notifications,
      ] as unknown as ConstructorParameters<typeof InvitationService>;
      await new InvitationService(...dependencies).createInvitation(
        'workspace',
        'inviter',
        { email: 'test@example.invalid', role: 'EXPERT' },
      );
      expect(mail.send).toHaveBeenCalledTimes(enabled ? 1 : 0);
      expect(notifications.createNotification).toHaveBeenCalledTimes(1);
    },
  );
});
