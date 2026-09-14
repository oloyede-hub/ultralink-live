import {
  ExecutionContext,
  ForbiddenException,
  Injectable,
  SetMetadata,
} from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { isUUID } from 'class-validator';
import { WorkspaceGuard } from './workspace.guard';
import { WorkspaceMemberService } from '../../workspace-member/workspace-member.service';
import { PrismaService } from '../../prisma/prisma.service';

type Scope = 'request' | 'case' | 'session';
export const CollaborationAccess = (scope: Scope) =>
  SetMetadata('collaborationAccess', scope);
interface ScopedRequest {
  method: string;
  params: Record<string, string>;
  user?: { userId: string };
}

@Injectable()
export class WorkspaceOrCollaborationGuard extends WorkspaceGuard {
  constructor(
    members: WorkspaceMemberService,
    private readonly prisma: PrismaService,
    private readonly reflector: Reflector,
  ) {
    super(members, reflector);
  }
  async canActivate(context: ExecutionContext): Promise<boolean> {
    try {
      return await super.canActivate(context);
    } catch (error) {
      if (!(error instanceof ForbiddenException)) throw error;
      const request = context.switchToHttp().getRequest<ScopedRequest>();
      const userId = request.user?.userId,
        { workspaceId, caseId, id, sessionId } = request.params;
      if (!userId || !isUUID(workspaceId || '')) throw error;
      const scope = this.reflector.getAllAndOverride<Scope>(
        'collaborationAccess',
        [context.getHandler(), context.getClass()],
      );
      let permitted = false;
      if (
        scope === 'case' &&
        request.method === 'GET' &&
        isUUID(caseId || '')
      ) {
        permitted = Boolean(
          await this.prisma.scheduledCollaboration.findFirst({
            where: {
              clinicalCaseId: caseId,
              clinicalCase: { workspaceId },
              expert: { userId },
              status: { in: ['PENDING', 'ACCEPTED'] },
            },
            select: { id: true },
          }),
        );
      } else if (scope === 'request') {
        if (isUUID(id || ''))
          permitted = Boolean(
            await this.prisma.scheduledCollaboration.findFirst({
              where: { id, clinicalCase: { workspaceId }, expert: { userId } },
              select: { id: true },
            }),
          );
        else if (
          request.method === 'GET' &&
          context.getHandler().name === 'caseRequests' &&
          isUUID(caseId || '')
        ) {
          permitted = Boolean(
            await this.prisma.scheduledCollaboration.findFirst({
              where: {
                clinicalCaseId: caseId,
                clinicalCase: { workspaceId },
                expert: { userId },
              },
              select: { id: true },
            }),
          );
        }
      } else if (scope === 'session' && isUUID(sessionId || '')) {
        permitted = Boolean(
          await this.prisma.liveSession.findFirst({
            where: {
              id: sessionId,
              clinicalCase: { workspaceId },
              collaboration: { is: { status: 'ACCEPTED', expert: { userId } } },
              participants: { some: { member: { userId } } },
            },
            select: { id: true },
          }),
        );
      }
      if (!permitted) throw error;
      return true;
    }
  }
}
