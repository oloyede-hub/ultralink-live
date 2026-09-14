import { ForbiddenException, Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { Prisma } from '../generated/prisma/client';
import {
  ClinicalCasePermission,
  clinicalCasePermissions,
} from './decorators/clinical-case-permission.decorator';

/** One predicate for both collection filtering and individual case authorization. */
export function caseParticipation(
  userId: string,
): Prisma.ClinicalCaseWhereInput {
  return {
    OR: [
      {
        assignments: {
          some: {
            member: { userId },
            status: { in: ['PENDING', 'ACCEPTED', 'COMPLETED'] },
          },
        },
      },
      {
        collaborations: {
          some: {
            expert: { userId },
            OR: [
              { status: 'ACCEPTED' },
              { status: 'PENDING', startsAt: { gt: new Date() } },
            ],
          },
        },
      },
      {
        liveRequests: {
          some: {
            expert: { userId },
            OR: [
              { status: 'ACCEPTED' },
              { status: 'PENDING', expiresAt: { gt: new Date() } },
            ],
          },
        },
      },
      {
        liveSessions: {
          some: {
            status: { in: ['WAITING', 'ACTIVE'] },
            participants: { some: { member: { userId }, leftAt: null } },
          },
        },
      },
    ],
  };
}

@Injectable()
export class ClinicalCaseAccessService {
  constructor(private readonly prisma: PrismaService) {}

  async scope(
    workspaceId: string,
    userId: string,
    permission: ClinicalCasePermission,
    allowExternalRead = false,
  ): Promise<Prisma.ClinicalCaseWhereInput> {
    const membership = await this.prisma.workspaceMember.findUnique({
      where: { workspaceId_userId: { workspaceId, userId } },
      include: { workspace: { select: { ownerId: true } } },
    });
    // Preserve the existing invitation-only, read-only exception for external collaborators.
    if (!membership) {
      if (allowExternalRead && permission === 'clinicalCase:read')
        return { workspaceId, ...caseParticipation(userId) };
      throw new ForbiddenException('You are not a member of this workspace.');
    }
    const role =
      membership.workspace.ownerId === userId ? 'OWNER' : membership.role;
    if (!clinicalCasePermissions[role].includes(permission))
      throw new ForbiddenException(
        'Your workspace role cannot perform this case action.',
      );
    if (
      role === 'OWNER' ||
      role === 'MANAGER' ||
      permission === 'clinicalCase:create'
    )
      return { workspaceId };
    const participation = caseParticipation(userId);
    return role === 'OPERATOR'
      ? { workspaceId, OR: [{ createdById: userId }, participation] }
      : { workspaceId, ...participation };
  }

  async assert(
    workspaceId: string,
    userId: string,
    permission: ClinicalCasePermission,
    caseId?: string,
    allowExternalRead = false,
  ) {
    const where = await this.scope(
      workspaceId,
      userId,
      permission,
      allowExternalRead,
    );
    if (
      caseId &&
      !(await this.prisma.clinicalCase.count({
        where: { AND: [where, { id: caseId }] },
      }))
    ) {
      throw new ForbiddenException(
        'You do not have access to this clinical case.',
      );
    }
  }
}
