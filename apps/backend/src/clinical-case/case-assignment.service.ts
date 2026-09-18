import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { memberInclude, expertView } from '../live-expert/live-expert.present';
import { AssignExpertsDto, AssignmentResponseDto } from './case-assignment.dto';
import type { Notification } from '../generated/prisma/client';
import { RealtimeService } from '../realtime/realtime.service';

const include = { member: { include: memberInclude } };
@Injectable()
export class CaseAssignmentService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly realtime: RealtimeService,
  ) {}

  async experts(workspaceId: string, caseId: string) {
    console.log('workspaceId:', workspaceId);
    console.log('caseId:', caseId);
    console.log('CASE ASSIGNMENT IS ABOUT TAKING PLACE');
    const clinicalCase = await this.prisma.clinicalCase.findFirst({
      where: { id: caseId, workspaceId },
    });
    if (!clinicalCase) throw new NotFoundException('Case not found.');
    const experts = await this.prisma.workspaceMember.findMany({
      where: { workspaceId, role: 'EXPERT', user: { deletedAt: null } },
      include: {
        ...memberInclude,
        user: {
          select: {
            ...memberInclude.user.select,
            hospital: true,
            country: true,
          },
        },
        clinicalCaseAssignments: {
          where: {
            clinicalCaseId: caseId,
            status: { in: ['PENDING', 'ACCEPTED'] },
          },
          select: { id: true },
        },
      },
      orderBy: { joinedAt: 'asc' },
    });
    return experts.map((expert) => ({
      ...expertView(expert),
      hospital: expert.user.hospital,
      country: expert.user.country,
      available: Boolean(
        expert.presence?.status === 'ONLINE' && expertView(expert).online,
      ),
      assigned: expert.clinicalCaseAssignments.length > 0,
    }));
  }

  async list(workspaceId: string, caseId: string) {
    const records = await this.prisma.clinicalCaseAssignment.findMany({
      where: { clinicalCaseId: caseId, clinicalCase: { workspaceId } },
      include,
      orderBy: { assignedAt: 'asc' },
    });
    return records.map(({ member, ...record }) => ({
      ...record,
      expert: expertView(member),
    }));
  }

  async send(
    workspaceId: string,
    caseId: string,
    userId: string,
    dto: AssignExpertsDto,
  ) {
    const notifications: Notification[] = [];
    await this.prisma.$transaction(async (tx) => {
      const lock = await tx.clinicalCase.updateMany({
        where: { id: caseId, workspaceId },
        data: { updatedAt: new Date() },
      });
      if (!lock.count) throw new NotFoundException('Case not found.');
      const clinicalCase = await tx.clinicalCase.findUniqueOrThrow({
        where: { id: caseId },
      });
      const previous = await tx.clinicalCaseAssignment.findMany({
        where: { clinicalCaseId: caseId, requestId: dto.requestId },
      });
      if (previous.length) {
        if (
          previous.length !== dto.experts.length ||
          previous.some(
            (record) =>
              record.assignedById !== userId ||
              !dto.experts.some(
                (entry) =>
                  entry.expertId === record.memberId &&
                  entry.role === record.role &&
                  (entry.message?.trim() || '') === (record.message || ''),
              ),
          )
        ) {
          throw new ConflictException(
            'This submission has already been used. Start a new assignment.',
          );
        }
        return;
      }
      if (['COMPLETED', 'CANCELLED'].includes(clinicalCase.status))
        throw new BadRequestException('Closed cases cannot be assigned.');
      for (const entry of dto.experts) {
        const expert = await tx.workspaceMember.findFirst({
          where: {
            id: entry.expertId,
            workspaceId,
            role: 'EXPERT',
            user: { deletedAt: null },
          },
        });
        if (!expert)
          throw new BadRequestException('Choose experts from this workspace.');
        const key = {
          clinicalCaseId_memberId: {
            clinicalCaseId: caseId,
            memberId: expert.id,
          },
        };
        const existing = await tx.clinicalCaseAssignment.findUnique({
          where: key,
        });
        if (existing && ['PENDING', 'ACCEPTED'].includes(existing.status))
          throw new ConflictException(
            'An expert is already assigned. Refresh the expert list.',
          );
        const data = {
          assignedById: userId,
          role: entry.role,
          message: entry.message?.trim() || null,
          requestId: dto.requestId,
          status: 'PENDING' as const,
          assignedAt: new Date(),
          acceptedAt: null,
          declinedAt: null,
        };
        await tx.clinicalCaseAssignment.upsert({
          where: key,
          create: { ...data, clinicalCaseId: caseId, memberId: expert.id },
          update: data,
        });
        const notification = await tx.notification.create({
          data: {
            userId: expert.userId,
            type: 'CASE_ASSIGNED',
            title: 'Case assignment request',
            body: 'Review your clinical case assignment and accept or decline.',
            data: {
              href: `/dashboard/cases/${caseId}?workspace=${workspaceId}#assignments`,
              workspaceId,
              caseId,
            },
          },
        });
        notifications.push(notification);
      }
      if (clinicalCase.status === 'OPEN')
        await tx.clinicalCase.update({
          where: { id: caseId },
          data: { status: 'ASSIGNED' },
        });
    });
    for (const notification of notifications)
      this.realtime.emitToUser(
        notification.userId,
        'notification:new',
        notification,
      );
    return (await this.list(workspaceId, caseId)).filter(
      (record) => record.requestId === dto.requestId,
    );
  }

  async respond(
    workspaceId: string,
    caseId: string,
    id: string,
    userId: string,
    dto: AssignmentResponseDto,
  ) {
    const notifications: Notification[] = [];
    await this.prisma.$transaction(async (tx) => {
      const lock = await tx.clinicalCase.updateMany({
        where: { id: caseId, workspaceId },
        data: { updatedAt: new Date() },
      });
      if (!lock.count) throw new NotFoundException('Case not found.');
      const record = await tx.clinicalCaseAssignment.findFirst({
        where: { id, clinicalCaseId: caseId },
        include,
      });
      if (!record) throw new NotFoundException('Assignment not found.');
      if (record.member.userId !== userId)
        throw new ForbiddenException('Only the invited expert can respond.');
      if (record.status === dto.status) return;
      if (record.status !== 'PENDING')
        throw new ConflictException(
          'This assignment has already been answered.',
        );
      const clinicalCase = await tx.clinicalCase.findUniqueOrThrow({
        where: { id: caseId },
      });
      if (['COMPLETED', 'CANCELLED'].includes(clinicalCase.status))
        throw new ConflictException('This case is closed.');
      await tx.clinicalCaseAssignment.update({
        where: { id },
        data: {
          status: dto.status,
          ...(dto.status === 'ACCEPTED'
            ? { acceptedAt: new Date() }
            : { declinedAt: new Date() }),
        },
      });
      if (
        dto.status === 'DECLINED' &&
        clinicalCase.status === 'ASSIGNED' &&
        !(await tx.clinicalCaseAssignment.count({
          where: {
            clinicalCaseId: caseId,
            status: { in: ['PENDING', 'ACCEPTED'] },
          },
        }))
      )
        await tx.clinicalCase.update({
          where: { id: caseId },
          data: { status: 'OPEN' },
        });
      const notification = await tx.notification.create({
        data: {
          userId: record.assignedById,
          type: 'CASE_UPDATED',
          title: `Assignment ${dto.status.toLowerCase()}`,
          body: 'An expert has responded to your assignment request.',
          data: {
            href: `/dashboard/cases/${caseId}?workspace=${workspaceId}#assignments`,
            workspaceId,
            caseId,
          },
        },
      });
      notifications.push(notification);
    });
    for (const notification of notifications)
      this.realtime.emitToUser(
        notification.userId,
        'notification:new',
        notification,
      );
    return this.list(workspaceId, caseId);
  }
}
