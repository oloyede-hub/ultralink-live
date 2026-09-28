import { Prisma } from '../generated/prisma/client';

export const userSelect = {
  id: true,
  firstName: true,
  lastName: true,
  professionalTitle: true,
  profession: true,
  specialty: true,
  avatarUrl: true,
} satisfies Prisma.UserSelect;
export const memberInclude = {
  user: { select: userSelect },
  presence: true,
} satisfies Prisma.WorkspaceMemberInclude;
export const requestInclude = {
  expert: { include: memberInclude },
  requester: { include: memberInclude },
  clinicalCase: {
    select: { id: true, workspaceId: true, title: true, reference: true },
  },
  liveSession: {
    select: { id: true, status: true, startedAt: true, createdAt: true },
  },
} satisfies Prisma.LiveExpertRequestInclude;

export function expertView(
  member: Prisma.WorkspaceMemberGetPayload<{ include: typeof memberInclude }>,
) {
  return {
    id: member.id,
    userId: member.user.id,
    name: [member.user.firstName, member.user.lastName].join(' '),
    title: member.user.professionalTitle || member.user.profession || 'Expert',
    profession: member.user.profession || '',
    specialty: member.user.specialty || 'Specialty not provided',
    avatarUrl: member.user.avatarUrl,
    online: Boolean(
      member.presence &&
      ['ONLINE', 'BUSY'].includes(member.presence.status) &&
      member.presence.lastSeenAt.getTime() > Date.now() - 90_000,
    ),
  };
}

export function requestView(
  record: Prisma.LiveExpertRequestGetPayload<{
    include: typeof requestInclude;
  }>,
) {
  return {
    id: record.id,
    caseId: record.clinicalCaseId,
    workspaceId: record.clinicalCase.workspaceId,
    caseTitle: record.clinicalCase.title,
    caseReference: record.clinicalCase.reference || record.clinicalCase.id,
    requesterName: [
      record.requester.user.firstName,
      record.requester.user.lastName,
    ].join(' '),
    requesterUserId: record.requester.userId,
    expert: expertView(record.expert),
    expertise: record.expertise,
    requestType: record.requestType,
    message: record.message,
    status: record.status.toLowerCase(),
    sessionId: record.liveSessionId,
    sessionStatus: record.liveSession?.status,
    sessionStartedAt:
      record.liveSession?.startedAt || record.liveSession?.createdAt,
    createdAt: record.createdAt,
    expiresAt: record.expiresAt,
  };
}

/** Shared eligibility rule for discovery and request creation. */
export function availableExpertWhere(
  workspaceId: string,
  userId: string,
  now = new Date(),
): Prisma.WorkspaceMemberWhereInput {
  return {
    workspaceId,
    role: 'EXPERT',
    userId: { not: userId },
    user: { deletedAt: null },
    presence: {
      is: {
        status: 'ONLINE',
        currentLiveSessionId: null,
        lastSeenAt: { gt: new Date(now.getTime() - 90_000) },
      },
    },
  };
}
