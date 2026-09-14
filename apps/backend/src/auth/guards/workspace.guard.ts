import {
  CanActivate,
  ExecutionContext,
  ForbiddenException,
  Injectable,
} from '@nestjs/common';
import { Request } from 'express';
import { Reflector } from '@nestjs/core';
import { WORKSPACE_ROLES_KEY } from '../decorators/workspace-roles.decorator';
import { WorkspaceRole } from '../../generated/prisma/enums';
import { Role } from 'src/generated/prisma/enums';
import { WorkspaceMember } from 'src/generated/prisma/client';
import { WorkspaceMemberService } from 'src/workspace-member/workspace-member.service';

interface WorkspaceRequest extends Request {
  user?: {
    userId: string;
    sessionId: string;
    role: Role;
  };
  params: {
    workspaceId?: string;
  };
  workspaceMember?: WorkspaceMember;
}

@Injectable()
export class WorkspaceGuard implements CanActivate {
  constructor(
    private readonly workspaceMemberService: WorkspaceMemberService,
    private readonly workspaceRoleReflector: Reflector,
  ) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const request = context.switchToHttp().getRequest<WorkspaceRequest>();

    const user = request.user;
    const workspaceId = request.params.workspaceId;

    if (!user) {
      throw new ForbiddenException('User not authenticated');
    }

    if (!workspaceId) {
      throw new ForbiddenException('Workspace ID is required');
    }

    if (user.role === Role.SUPER_ADMIN) {
      return true;
    }

    const membership = await this.workspaceMemberService.findMembership(
      user.userId,
      workspaceId,
    );

    if (!membership) {
      throw new ForbiddenException('You are not a member of this workspace');
    }

    request.workspaceMember = membership;

    const roles = this.workspaceRoleReflector.getAllAndOverride<
      WorkspaceRole[]
    >(WORKSPACE_ROLES_KEY, [context.getHandler(), context.getClass()]);
    if (roles?.length && !roles.includes(membership.role))
      throw new ForbiddenException(
        'Your workspace role cannot perform this action.',
      );

    return true;
  }
}
