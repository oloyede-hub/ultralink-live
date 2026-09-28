import 'reflect-metadata';
import { Reflector } from '@nestjs/core';
import { GUARDS_METADATA } from '@nestjs/common/constants';
import type { ExecutionContext } from '@nestjs/common';
import { AdminController } from '../../src/admin/admin.controller';
import { RolesGuard } from '../../src/auth/guards/roles.guard';
import { JwtAuthGuard } from '../../src/auth/guards/jwt-auth.guard';
jest.mock('../../src/prisma/prisma.service', () => ({
  PrismaService: class {},
}));
describe('Platform authorization', () => {
  it('requires authentication plus global role authorization on every admin endpoint', () => {
    expect(Reflect.getMetadata(GUARDS_METADATA, AdminController)).toEqual([
      JwtAuthGuard,
      RolesGuard,
    ]);
  });
  for (const method of [
    'dashboard',
    'workspaces',
    'workspace',
    'audit',
    'systemHealth',
  ] as const) {
    it.each(['USER', 'OWNER', 'MANAGER', 'OPERATOR', 'EXPERT', undefined])(
      `${method} denies global role %s regardless of workspace membership`,
      (role) => {
        const context = {
          getClass: () => AdminController,
          getHandler: () => AdminController.prototype[method],
          switchToHttp: () => ({
            getRequest: () => ({
              user: { role },
              currentMember: { role: 'OWNER' },
            }),
          }),
        } as unknown as ExecutionContext;
        expect(new RolesGuard(new Reflector()).canActivate(context)).toBe(
          false,
        );
      },
    );
    it(`${method} allows Super Admin without any workspace membership`, () => {
      const context = {
        getClass: () => AdminController,
        getHandler: () => AdminController.prototype[method],
        switchToHttp: () => ({
          getRequest: () => ({ user: { role: 'SUPER_ADMIN' } }),
        }),
      } as unknown as ExecutionContext;
      expect(new RolesGuard(new Reflector()).canActivate(context)).toBe(true);
    });
  }
});
