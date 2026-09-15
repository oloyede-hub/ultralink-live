import { Prisma } from '../generated/prisma/client';
import {
  collaborationInclude,
  collaborationView,
} from '../collaboration/collaboration.present';
import { requestInclude, userSelect } from '../live-expert/live-expert.present';
export const hubCase = {
  id: true,
  workspaceId: true,
  title: true,
  reference: true,
  study: true,
  modality: true,
  priority: true,
  status: true,
  workspace: { select: { name: true } },
} satisfies Prisma.ClinicalCaseSelect;
export const hubSession = {
  clinicalCase: { select: hubCase },
  participants: {
    include: {
      member: { include: { user: { select: userSelect }, presence: true } },
    },
  },
} satisfies Prisma.LiveSessionInclude;
export const hubScheduled = {
  ...collaborationInclude,
  clinicalCase: { select: hubCase },
};
export const hubRequest = {
  ...requestInclude,
  clinicalCase: { select: hubCase },
};
type Case = Prisma.ClinicalCaseGetPayload<{ select: typeof hubCase }>;
const context = (record: Case) => ({
  workspaceId: record.workspaceId,
  workspaceName: record.workspace.name,
  caseId: record.id,
  caseTitle: record.title,
  caseReference: record.reference || record.id,
  examination: record.study || record.modality,
  priority: record.priority,
});
const person = (user: {
  id: string;
  firstName: string;
  lastName: string;
  avatarUrl: string | null;
}) => ({
  id: user.id,
  name: [user.firstName, user.lastName].join(' '),
  avatarUrl: user.avatarUrl,
});
const open = (record: Case) =>
  !['COMPLETED', 'CANCELLED'].includes(record.status);
export function sessionItem(
  record: Prisma.LiveSessionGetPayload<{ include: typeof hubSession }>,
  userId: string,
) {
  const participant = record.participants.find(
    (p) => p.member.userId === userId,
  );
  const experts = record.participants
    .filter((p) => p.role === 'EXPERT')
    .map((p) => person(p.member.user));
  return {
    ...context(record.clinicalCase),
    id: record.id,
    kind: 'session' as const,
    status: record.status,
    sessionId: record.id,
    createdAt: record.createdAt,
    startsAt: record.startedAt,
    endsAt: record.endedAt,
    experts,
    canJoin: Boolean(
      participant &&
      open(record.clinicalCase) &&
      record.status !== 'ENDED' &&
      (!participant.member.presence?.currentLiveSessionId ||
        participant.member.presence.currentLiveSessionId === record.id),
    ),
    canViewSession: Boolean(participant),
    canRespond: false,
    canReviewRequest: false,
    incoming: false,
    expertise: '',
    requesterName: '',
  };
}
export function scheduledItem(
  record: Prisma.ScheduledCollaborationGetPayload<{
    include: typeof hubScheduled;
  }>,
  userId: string,
) {
  const participating = [
    record.requester.userId,
    record.expert.userId,
  ].includes(userId);
  const view = collaborationView(record);
  const status =
    record.status === 'PENDING' && record.startsAt <= new Date()
      ? 'EXPIRED'
      : record.status;
  return {
    ...context(record.clinicalCase),
    id: record.id,
    kind: 'scheduled' as const,
    status,
    sessionId: record.liveSessionId,
    createdAt: record.createdAt,
    startsAt: record.startsAt,
    endsAt: record.endsAt,
    experts: [person(record.expert.user)],
    canJoin:
      participating &&
      open(record.clinicalCase) &&
      view.canJoin &&
      record.liveSession?.status !== 'ENDED',
    canViewSession: participating,
    canReviewRequest: participating,
    canRespond:
      record.expert.userId === userId &&
      status === 'PENDING' &&
      open(record.clinicalCase),
    incoming: record.expert.userId === userId,
    expertise: record.expert.user.specialty || '',
    requesterName: person(record.requester.user).name,
  };
}
export function requestItem(
  record: Prisma.LiveExpertRequestGetPayload<{ include: typeof hubRequest }>,
  userId: string,
) {
  const status =
    record.status === 'PENDING' && record.expiresAt <= new Date()
      ? 'EXPIRED'
      : record.status;
  return {
    ...context(record.clinicalCase),
    id: record.id,
    kind: 'request' as const,
    status,
    sessionId: record.liveSessionId,
    createdAt: record.createdAt,
    startsAt: null,
    endsAt: null,
    experts: [person(record.expert.user)],
    canJoin: false,
    canViewSession: false,
    canReviewRequest: [record.requester.userId, record.expert.userId].includes(
      userId,
    ),
    canRespond:
      record.expert.userId === userId &&
      status === 'PENDING' &&
      open(record.clinicalCase),
    incoming: record.expert.userId === userId,
    expertise: record.expertise,
    requesterName: person(record.requester.user).name,
  };
}
