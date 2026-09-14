import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { Prisma, ClinicalCaseStatus } from '../generated/prisma/client';
import { ListCasesDto } from './list-cases.dto';
import { expertView, memberInclude } from '../live-expert/live-expert.present';
import { ClinicalCaseAccessService } from '../auth/clinical-case-access.service';

const statuses: Record<string, ClinicalCaseStatus[]> = {
  open: ['OPEN'],
  progress: ['ASSIGNED', 'LIVE'],
  review: ['REPORTING'],
  closed: ['COMPLETED', 'CANCELLED'],
};
const active = ['PENDING', 'ACCEPTED'] as const;

@Injectable()
export class CaseListService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly access: ClinicalCaseAccessService,
  ) {}

  async experts(workspaceId: string) {
    const members = await this.prisma.workspaceMember.findMany({
      where: { workspaceId, role: 'EXPERT', user: { deletedAt: null } },
      include: memberInclude,
      orderBy: { joinedAt: 'asc' },
    });
    return members.map(expertView);
  }

  async list(workspaceId: string, userId: string, query: ListCasesDto) {
    const filters: Prisma.ClinicalCaseWhereInput[] = [
      await this.access.scope(workspaceId, userId, 'clinicalCase:read'),
    ];
    if (query.search?.trim())
      filters.push({
        OR: ['title', 'reference', 'patientReference'].map((field) => ({
          [field]: { contains: query.search!.trim(), mode: 'insensitive' },
        })),
      });
    if (query.modality) filters.push({ modality: query.modality });
    if (query.priority) filters.push({ priority: query.priority });
    if (query.expertId)
      filters.push({
        assignments: {
          some: { memberId: query.expertId, status: { in: [...active] } },
        },
      });
    if (query.from || query.to) {
      const from = query.from
        ? new Date(query.from + 'T00:00:00+01:00')
        : undefined;
      const to = query.to ? new Date(query.to + 'T00:00:00+01:00') : undefined;
      if (
        (from && !Number.isFinite(from.getTime())) ||
        (to && !Number.isFinite(to.getTime())) ||
        (from && to && from > to)
      ) {
        throw new BadRequestException('Choose a valid date range.');
      }
      filters.push({
        createdAt: {
          gte: from,
          lt: to ? new Date(to.getTime() + 86400000) : undefined,
        },
      });
    }
    const mine: Prisma.ClinicalCaseWhereInput = {
      OR: [
        { createdById: userId },
        {
          assignments: {
            some: { member: { userId }, status: { in: [...active] } },
          },
        },
      ],
    };
    const countFilters = [...filters];
    if (query.status) filters.push({ status: { in: statuses[query.status] } });
    if (query.tab === 'mine') filters.push(mine);
    else if (statuses[query.tab])
      filters.push({ status: { in: statuses[query.tab] } });
    const where = { AND: filters };
    const grouped = this.prisma.clinicalCase.groupBy({
      by: ['status'],
      orderBy: { status: 'asc' },
      where: { AND: countFilters },
      _count: { _all: true },
    });
    const [total, groups, myCount, items] = await this.prisma.$transaction([
      this.prisma.clinicalCase.count({ where }),
      grouped,
      this.prisma.clinicalCase.count({
        where: { AND: [...countFilters, mine] },
      }),
      this.prisma.clinicalCase.findMany({
        where,
        skip: (query.page - 1) * query.pageSize,
        take: query.pageSize,
        orderBy: [{ createdAt: query.order }, { id: query.order }],
        select: {
          id: true,
          reference: true,
          title: true,
          patientReference: true,
          modality: true,
          priority: true,
          status: true,
          createdAt: true,
          workspaceId: true,
          attachments: {
            where: { mimeType: { startsWith: 'image/' } },
            take: 1,
            select: { id: true },
          },
          assignments: {
            where: { status: { in: [...active] } },
            include: { member: { include: memberInclude } },
          },
        },
      }),
    ]);
    const counts: Record<string, number> = {
      all: 0,
      open: 0,
      progress: 0,
      review: 0,
      closed: 0,
      mine: myCount,
    };
    for (const group of groups) {
      counts.all += group._count._all;
      const key = Object.keys(statuses).find((key) =>
        statuses[key].includes(group.status),
      );
      if (key) counts[key] += group._count._all;
    }
    return {
      total,
      counts,
      page: query.page,
      pageSize: query.pageSize,
      items: items.map((item) => ({
        ...item,
        reference: item.reference || item.id,
        experts: item.assignments.map((assignment) =>
          expertView(assignment.member),
        ),
        assignments: undefined,
      })),
    };
  }

  async assign(
    workspaceId: string,
    caseId: string,
    userId: string,
    expertId: string,
  ) {
    return this.prisma.$transaction(async (tx) => {
      // Lock the case before checking its status or inserting an assignment.
      const locked = await tx.clinicalCase.updateMany({
        where: { id: caseId, workspaceId },
        data: { updatedAt: new Date() },
      });
      if (!locked.count) throw new NotFoundException('Case not found.');
      const clinicalCase = await tx.clinicalCase.findUniqueOrThrow({
        where: { id: caseId },
      });
      if (['COMPLETED', 'CANCELLED'].includes(clinicalCase.status))
        throw new BadRequestException('Closed cases cannot be assigned.');
      const expert = await tx.workspaceMember.findFirst({
        where: {
          id: expertId,
          workspaceId,
          role: 'EXPERT',
          user: { deletedAt: null },
        },
      });
      if (!expert)
        throw new NotFoundException('Choose an expert in this workspace.');
      const existing = await tx.clinicalCaseAssignment.findUnique({
        where: {
          clinicalCaseId_memberId: {
            clinicalCaseId: caseId,
            memberId: expertId,
          },
        },
      });
      if (existing && ['PENDING', 'ACCEPTED'].includes(existing.status))
        return existing;
      const assignment = await tx.clinicalCaseAssignment.upsert({
        where: {
          clinicalCaseId_memberId: {
            clinicalCaseId: caseId,
            memberId: expertId,
          },
        },
        create: {
          clinicalCaseId: caseId,
          memberId: expertId,
          assignedById: userId,
          status: 'PENDING',
        },
        update: {
          assignedById: userId,
          status: 'PENDING',
          assignedAt: new Date(),
          acceptedAt: null,
          declinedAt: null,
        },
      });
      if (clinicalCase.status === 'OPEN')
        await tx.clinicalCase.update({
          where: { id: caseId },
          data: { status: 'ASSIGNED' },
        });
      await tx.notification.create({
        data: {
          userId: expert.userId,
          type: 'CASE_ASSIGNED',
          title: 'Clinical case assigned',
          body: 'A clinical case has been assigned to you.',
          data: {
            href: `/dashboard/cases/${caseId}?workspace=${workspaceId}`,
            workspaceId,
            caseId,
          },
        },
      });
      return assignment;
    });
  }
}
