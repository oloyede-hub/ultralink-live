import { BadRequestException } from '@nestjs/common';
import { Prisma } from '../generated/prisma/client';
import { memberInclude, expertView } from '../live-expert/live-expert.present';

export const SLOT_TIMES = [
  '09:00',
  '10:30',
  '13:00',
  '14:30',
  '16:00',
  '17:30',
];
export const DURATION_MS = 30 * 60_000;
export const collaborationInclude = {
  expert: { include: memberInclude },
  requester: { include: memberInclude },
  clinicalCase: {
    select: {
      id: true,
      title: true,
      reference: true,
      workspaceId: true,
      status: true,
    },
  },
  liveSession: { select: { id: true, status: true } },
} satisfies Prisma.ScheduledCollaborationInclude;
export type CollaborationRecord = Prisma.ScheduledCollaborationGetPayload<{
  include: typeof collaborationInclude;
}>;
export function collaborationView(record: CollaborationRecord) {
  const now = Date.now();
  return {
    id: record.id,
    caseId: record.clinicalCaseId,
    workspaceId: record.clinicalCase.workspaceId,
    caseTitle: record.clinicalCase.title,
    caseReference: record.clinicalCase.reference || record.clinicalCase.id,
    requesterUserId: record.requester.userId,
    requesterName: [
      record.requester.user.firstName,
      record.requester.user.lastName,
    ].join(' '),
    expert: expertView(record.expert),
    startsAt: record.startsAt,
    endsAt: record.endsAt,
    timezone: record.timezone,
    durationMinutes: 30,
    message: record.message,
    status: record.status.toLowerCase(),
    createdAt: record.createdAt,
    respondedAt: record.respondedAt,
    sessionId: record.liveSessionId,
    sessionStatus: record.liveSession?.status,
    canJoin:
      record.status === 'ACCEPTED' &&
      (Boolean(record.liveSessionId) ||
        (now >= record.startsAt.getTime() - 10 * 60_000 &&
          now < record.endsAt.getTime())),
    canCancel:
      ['PENDING', 'ACCEPTED'].includes(record.status) &&
      !record.liveSessionId &&
      record.startsAt.getTime() > now,
  };
}
export function daySlots(day: string) {
  const midnight = new Date(day + 'T00:00:00Z');
  if (
    !/^\d{4}-\d{2}-\d{2}$/.test(day) ||
    !Number.isFinite(midnight.getTime()) ||
    midnight.toISOString().slice(0, 10) !== day
  )
    throw new BadRequestException('Choose a valid date.');
  return SLOT_TIMES.map((time) => new Date(day + 'T' + time + ':00+01:00'));
}
export function validateStart(value: string) {
  const start = new Date(value);
  if (
    !Number.isFinite(start.getTime()) ||
    start.getTime() <= Date.now() ||
    start.getTime() > Date.now() + 90 * 86400_000
  )
    throw new BadRequestException(
      'Choose a future time within the next 90 days.',
    );
  const day = new Date(start.getTime() + 3600_000).toISOString().slice(0, 10);
  if (!daySlots(day).some((slot) => slot.getTime() === start.getTime()))
    throw new BadRequestException('Choose one of the offered WAT time slots.');
  return start;
}
export function calendarFile(record: CollaborationRecord) {
  const stamp = (date: Date) =>
    date
      .toISOString()
      .replace(/[-:]/g, '')
      .replace(/\.\d{3}Z$/, 'Z');
  const escape = (value: string) =>
    value
      .replace(/\\/g, '\\\\')
      .replace(/\r?\n|\r/g, '\\n')
      .replace(/,/g, '\\,')
      .replace(/;/g, '\\;');
  const lines = [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//UltraLink//Collaboration//EN',
    'CALSCALE:GREGORIAN',
    'BEGIN:VEVENT',
    'UID:' + record.id + '@ultralink',
    'DTSTAMP:' + stamp(new Date()),
    'DTSTART:' + stamp(record.startsAt),
    'DTEND:' + stamp(record.endsAt),
    'SUMMARY:' + escape('Clinical collaboration: ' + record.clinicalCase.title),
    'DESCRIPTION:' +
      escape(
        'Collaboration with ' +
          record.expert.user.firstName +
          ' ' +
          record.expert.user.lastName +
          '. Open UltraLink to join the session.',
      ),
    'STATUS:CONFIRMED',
    'BEGIN:VALARM',
    'TRIGGER:-PT15M',
    'ACTION:DISPLAY',
    'DESCRIPTION:Clinical collaboration starts in 15 minutes',
    'END:VALARM',
    'END:VEVENT',
    'END:VCALENDAR',
  ];
  return (
    lines
      .map((line) => {
        let folded = '',
          bytes = 0;
        for (const char of line) {
          const size = Buffer.byteLength(char);
          if (bytes + size > 75) {
            folded += '\r\n ';
            bytes = 1;
          }
          folded += char;
          bytes += size;
        }
        return folded;
      })
      .join('\r\n') + '\r\n'
  );
}
