import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';

@Injectable()
export class CaseDiscussionService {
  constructor(private readonly prisma: PrismaService) {}
  private async check(workspaceId: string, caseId: string) {
    if (
      !(await this.prisma.clinicalCase.count({
        where: { id: caseId, workspaceId },
      }))
    )
      throw new NotFoundException('Case not found.');
  }
  async list(workspaceId: string, caseId: string) {
    await this.check(workspaceId, caseId);
    const messages = await this.prisma.clinicalCaseMessage.findMany({
      where: { clinicalCaseId: caseId, liveSessionId: null },
      orderBy: [{ createdAt: 'desc' }, { id: 'desc' }],
      take: 100,
      select: {
        id: true,
        content: true,
        createdAt: true,
        sender: { select: { firstName: true, lastName: true } },
      },
    });
    return messages.reverse();
  }
  async send(
    workspaceId: string,
    caseId: string,
    userId: string,
    content: string,
  ) {
    await this.check(workspaceId, caseId);
    return this.prisma.clinicalCaseMessage.create({
      data: { clinicalCaseId: caseId, senderId: userId, content, type: 'TEXT' },
    });
  }
}
