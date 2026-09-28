import { Prisma } from '../generated/prisma/client';
import { DashboardCase } from './owner-dashboard.dto';
const personSelect = { firstName: true, lastName: true } as const;
const memberSelect = { user: { select: personSelect } } as const;
export const caseSelect = {
  id: true,
  reference: true,
  title: true,
  study: true,
  patientReference: true,
  status: true,
  priority: true,
  createdAt: true,
  updatedAt: true,
  assignments: {
    orderBy: { assignedAt: 'desc' },
    select: {
      status: true,
      member: { select: { role: true, ...memberSelect } },
    },
  },
} satisfies Prisma.ClinicalCaseSelect;
type CaseRecord = Prisma.ClinicalCaseGetPayload<{ select: typeof caseSelect }>;
const name = (user: { firstName: string; lastName: string }) =>
  `${user.firstName} ${user.lastName}`.trim();
export function caseView(record: CaseRecord): DashboardCase {
  const people = (role: string) =>
    record.assignments
      .filter((a) => a.member.role === role && a.status !== 'DECLINED')
      .map((a) => name(a.member.user))
      .join(', ') || null;
  return {
    id: record.id,
    reference: record.reference,
    examination: record.study || record.title,
    patientReference: record.patientReference,
    operator: people('OPERATOR'),
    expert: people('EXPERT'),
    status: record.status,
    priority: record.priority,
    createdAt: record.createdAt.toISOString(),
  };
}
