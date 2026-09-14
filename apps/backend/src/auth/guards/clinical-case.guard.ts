import {
  CanActivate,
  ExecutionContext,
  ForbiddenException,
  Injectable,
} from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { isUUID } from 'class-validator';
import { ClinicalCaseAccessService } from '../clinical-case-access.service';
import {
  CASE_PERMISSION_KEY,
  ClinicalCasePermission,
} from '../decorators/clinical-case-permission.decorator';

@Injectable()
export class ClinicalCaseGuard implements CanActivate {
  constructor(
    private readonly access: ClinicalCaseAccessService,
    private readonly reflector: Reflector,
  ) {}
  async canActivate(context: ExecutionContext) {
    const request = context.switchToHttp().getRequest<{
      user?: { userId: string };
      method: string;
      params: { workspaceId: string; caseId?: string };
    }>();
    const permission = this.reflector.getAllAndOverride<ClinicalCasePermission>(
      CASE_PERMISSION_KEY,
      [context.getHandler(), context.getClass()],
    );
    const { workspaceId, caseId } = request.params;
    if (
      !permission ||
      !request.user ||
      !isUUID(workspaceId) ||
      (caseId && !isUUID(caseId))
    )
      throw new ForbiddenException('Invalid clinical case access.');
    const externalRead =
      request.method === 'GET' &&
      this.reflector.get<string>(
        'collaborationAccess',
        context.getHandler(),
      ) === 'case';
    await this.access.assert(
      workspaceId,
      request.user.userId,
      permission,
      caseId,
      externalRead,
    );
    return true;
  }
}
