import { BadRequestException, Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { ClinicalCaseAccessService } from '../auth/clinical-case-access.service';
import {
  collaborationInclude,
  collaborationView,
} from '../collaboration/collaboration.present';
import {
  CalendarEvent,
  CalendarPerson,
  CalendarQueryDto,
} from './calendar.dto';

const personSelect = {
  id: true,
  firstName: true,
  lastName: true,
  avatarUrl: true,
} as const;
const caseSelect = {
  id: true,
  title: true,
  reference: true,
  workspaceId: true,
} as const;
const person = (user: {
  id: string;
  firstName: string;
  lastName: string;
  avatarUrl: string | null;
}): CalendarPerson => ({
  id: user.id,
  name: `${user.firstName} ${user.lastName}`,
  avatarUrl: user.avatarUrl,
});

@Injectable()
export class CalendarService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly access: ClinicalCaseAccessService,
  ) {}

  async list(workspaceId: string, userId: string, query: CalendarQueryDto) {
    const start = new Date(query.start),
      end = new Date(query.end),
      now = new Date();
    if (
      !Number.isFinite(start.getTime()) ||
      !Number.isFinite(end.getTime()) ||
      end <= start ||
      end.getTime() - start.getTime() > 62 * 86400_000
    ) {
      throw new BadRequestException('Choose a date range of at most 62 days.');
    }
    const clinicalCase = await this.access.scope(
      workspaceId,
      userId,
      'clinicalCase:read',
    );
    const [collaborations, sessions] = await Promise.all([
      this.prisma.scheduledCollaboration.findMany({
        where: { clinicalCase, startsAt: { lt: end }, endsAt: { gt: start } },
        include: collaborationInclude,
        orderBy: { startsAt: 'asc' },
        take: 1001,
      }),
      this.prisma.liveSession.findMany({
        // A collaboration keeps its stable calendar ID after a room is opened.
        where: {
          clinicalCase,
          collaboration: null,
          startedAt: { not: null, lt: end },
          OR: [
            { endedAt: { gt: start } },
            { endedAt: null, status: { in: ['WAITING', 'ACTIVE'] } },
          ],
        },
        include: {
          clinicalCase: { select: caseSelect },
          startedBy: { select: personSelect },
          participants: {
            include: {
              member: { include: { user: { select: personSelect } } },
            },
          },
        },
        orderBy: { startedAt: 'asc' },
        take: 1001,
      }),
    ]);
    if (collaborations.length > 1000 || sessions.length > 1000)
      throw new BadRequestException(
        'Too many events. Choose a shorter date range.',
      );

    const scheduled: CalendarEvent[] = collaborations.map((record) => {
      const view = collaborationView(record);
      const participating = [
        record.requester.userId,
        record.expert.userId,
      ].includes(userId);
      const status =
        record.liveSession?.status === 'ACTIVE'
          ? 'active'
          : record.liveSession?.status === 'ENDED'
            ? 'completed'
            : record.status === 'PENDING' && record.startsAt <= now
              ? 'expired'
              : record.status === 'ACCEPTED'
                ? 'confirmed'
                : record.status.toLowerCase();
      return {
        id: `collaboration:${record.id}`,
        type: 'SCHEDULED_COLLABORATION',
        title: record.clinicalCase.title,
        startAt: record.startsAt,
        endAt: record.endsAt,
        status,
        workspaceId,
        caseId: record.clinicalCaseId,
        caseTitle: record.clinicalCase.title,
        caseReference: view.caseReference,
        createdBy: person(record.requester.user),
        participants: [
          person(record.requester.user),
          person(record.expert.user),
        ],
        assignedUserIds: [record.expert.userId],
        message: record.message,
        collaborationId: record.id,
        sessionId: record.liveSessionId,
        canJoin:
          participating &&
          !['COMPLETED', 'CANCELLED'].includes(record.clinicalCase.status) &&
          view.canJoin &&
          !['ENDED', 'CANCELLED'].includes(record.liveSession?.status || ''),
        canCancel: record.requester.userId === userId && view.canCancel,
        canManageRequest: participating,
      };
    });
    const live: CalendarEvent[] = sessions.map((record) => ({
      id: `session:${record.id}`,
      type: 'LIVE_COLLABORATION',
      title: record.clinicalCase.title,
      startAt: record.startedAt!,
      endAt: record.endedAt,
      status:
        record.status === 'ENDED' ? 'completed' : record.status.toLowerCase(),
      workspaceId,
      caseId: record.clinicalCaseId,
      caseTitle: record.clinicalCase.title,
      caseReference: record.clinicalCase.reference || record.clinicalCaseId,
      createdBy: person(record.startedBy),
      participants: record.participants.map((p) => person(p.member.user)),
      assignedUserIds: record.participants
        .filter((p) => p.role !== 'HOST')
        .map((p) => p.member.userId),
      message: '',
      collaborationId: null,
      sessionId: record.id,
      canJoin:
        ['WAITING', 'ACTIVE'].includes(record.status) &&
        record.participants.some(
          (p) => p.member.userId === userId && !p.leftAt,
        ),
      canCancel: false,
      canManageRequest: false,
    }));
    const events = [...scheduled, ...live]
      .filter((event) => {
        if (!event.endAt && start > now) return false;
        const created = event.createdBy.id === userId;
        const assigned = event.assignedUserIds.includes(userId);
        const mine = created || event.participants.some((p) => p.id === userId);
        if (
          (query.scope === 'created' && !created) ||
          (query.scope === 'assigned' && !assigned) ||
          ((!query.scope || query.scope === 'mine') && !mine)
        )
          return false;
        if (query.type && event.type !== query.type) return false;
        if (query.status && query.status !== 'all')
          return event.status === query.status;
        return (
          query.status === 'all' ||
          !['cancelled', 'declined', 'expired'].includes(event.status)
        );
      })
      .sort((a, b) => a.startAt.getTime() - b.startAt.getTime());
    return { events };
  }
}
