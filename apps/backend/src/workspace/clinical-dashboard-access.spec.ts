import { ForbiddenException, type ExecutionContext } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { WorkspaceGuard } from '../auth/guards/workspace.guard';
import type { WorkspaceMemberService } from '../workspace-member/workspace-member.service';
jest.mock(
  'src/generated/prisma/enums',
  () => ({ Role: { SUPER_ADMIN: 'SUPER_ADMIN' } }),
  { virtual: true },
);
jest.mock(
  'src/workspace-member/workspace-member.service',
  () => ({ WorkspaceMemberService: class {} }),
  { virtual: true },
);
describe.each(['MANAGER', 'OPERATOR'])(
  '%s dashboard workspace guard',
  (allowed) => {
    it.each(['OWNER', 'MANAGER', 'OPERATOR', 'EXPERT', null])(
      'checks current membership %s',
      async (role) => {
        const findMembership = jest
          .fn()
          .mockResolvedValue(role ? { role } : null);
        const guard = new WorkspaceGuard(
          { findMembership } as unknown as WorkspaceMemberService,
          { getAllAndOverride: () => [allowed] } as unknown as Reflector,
        );
        const context = {
          switchToHttp: () => ({
            getRequest: () => ({
              user: { userId: 'user-a', role: 'USER' },
              params: { workspaceId: 'workspace-a' },
            }),
          }),
          getHandler: () => ({}),
          getClass: () => ({}),
        } as unknown as ExecutionContext;
        if (role === allowed)
          await expect(guard.canActivate(context)).resolves.toBe(true);
        else
          await expect(guard.canActivate(context)).rejects.toThrow(
            ForbiddenException,
          );
        expect(findMembership).toHaveBeenCalledWith('user-a', 'workspace-a');
      },
    );
  },
);
