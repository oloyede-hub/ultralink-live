import { ForbiddenException } from '@nestjs/common';
import {
  ManagerDashboardService,
  managerCaseFilters,
} from './manager-dashboard.service';
import {
  OperatorDashboardService,
  operatorCaseFilters,
} from './operator-dashboard.service';
import { availableExpertWhere } from '../live-expert/live-expert.present';
import type { PrismaService } from '../prisma/prisma.service';
import type { ClinicalCaseAccessService } from '../auth/clinical-case-access.service';
import type { OwnerDashboardService } from './owner-dashboard.service';
jest.mock('../prisma/prisma.service', () => ({ PrismaService: class {} }));
const scope = { workspaceId: 'workspace-a', createdById: 'operator-a' };
function fixture() {
  const prisma = {
    clinicalCase: {
      count: jest.fn().mockResolvedValue(3),
      findMany: jest.fn().mockResolvedValue([]),
    },
    liveSession: {
      count: jest.fn().mockResolvedValue(1),
      findMany: jest.fn().mockResolvedValue([]),
    },
    scheduledCollaboration: {
      count: jest.fn().mockResolvedValue(2),
      findMany: jest.fn().mockResolvedValue([]),
    },
    workspaceMember: { findMany: jest.fn().mockResolvedValue([]) },
    $transaction: jest.fn((queries: Promise<unknown>[]) =>
      Promise.all(queries),
    ),
  };
  const access = { scope: jest.fn().mockResolvedValue(scope) };
  const overview = {
    summary: jest.fn().mockResolvedValue({
      generatedAt: new Date().toISOString(),
      timezone: 'Africa/Lagos',
      metrics: { openCases: 3, liveSessions: 1, scheduledSessions: 2 },
      attentionCases: [],
      activeCollaborations: [],
      teamSummary: { total: 4 },
      todaysSchedule: [],
    }),
  };
  return {
    prisma,
    access,
    overview,
    operator: new OperatorDashboardService(
      prisma as unknown as PrismaService,
      access as unknown as ClinicalCaseAccessService,
    ),
    manager: new ManagerDashboardService(
      prisma as unknown as PrismaService,
      access as unknown as ClinicalCaseAccessService,
      overview as unknown as OwnerDashboardService,
    ),
  };
}
describe('Clinical dashboard isolation and aggregation', () => {
  it.each(['operator', 'manager'] as const)(
    'rejects failed case authorization before %s reads',
    async (role) => {
      const f = fixture();
      f.access.scope.mockRejectedValue(new ForbiddenException());
      await expect(
        f[role].summary('workspace-a', 'operator-a', { tab: 'all', page: 1 }),
      ).rejects.toThrow(ForbiddenException);
      expect(f.prisma.clinicalCase.count).not.toHaveBeenCalled();
      expect(f.overview.summary).not.toHaveBeenCalled();
    },
  );
  it('retains access predicates for every operator and manager tab', () => {
    for (const filters of [
      operatorCaseFilters(scope, new Date()),
      managerCaseFilters(scope, 'workspace-a', new Date()),
    ])
      for (const filter of Object.values(filters))
        expect(JSON.stringify(filter)).toContain(JSON.stringify(scope));
  });
  it('paginates authorized operator cases and counts sessions once', async () => {
    const f = fixture();
    const result = await f.operator.summary('workspace-a', 'operator-a', {
      tab: 'awaiting',
      page: 2,
    });
    expect(result.metrics?.liveSessions).toBe(1);
    expect(result.metrics?.scheduledSessions).toBe(2);
    expect(f.prisma.clinicalCase.findMany).toHaveBeenCalledWith(
      expect.objectContaining({ skip: 5, take: 5 }),
    );
    const schedules = f.prisma.scheduledCollaboration.count.mock.calls as {
      where: unknown;
    }[][];
    expect(schedules[0][0].where).toMatchObject({
      liveSessionId: null,
      requester: { workspaceId: 'workspace-a', userId: 'operator-a' },
    });
    const sessions = f.prisma.liveSession.count.mock.calls as {
      where: unknown;
    }[][];
    expect(sessions[0][0].where).toMatchObject({
      participants: {
        some: { member: { workspaceId: 'workspace-a', userId: 'operator-a' } },
      },
    });
  });
  it('passes the authorized scope to shared manager operational queries', async () => {
    const f = fixture();
    await f.manager.summary('workspace-a', 'manager-a', {
      tab: 'unassigned',
      page: 2,
    });
    expect(f.overview.summary).toHaveBeenCalledWith('workspace-a', {
      AND: [scope, { workspaceId: 'workspace-a' }],
    });
    expect(f.prisma.clinicalCase.findMany).toHaveBeenCalledWith(
      expect.objectContaining({ take: 5, skip: 5 }),
    );
  });
  it('preserves the worklist when operator discovery fails', async () => {
    const f = fixture();
    f.prisma.workspaceMember.findMany.mockRejectedValue(
      new Error('unavailable'),
    );
    const result = await f.operator.summary('workspace-a', 'operator-a', {
      tab: 'all',
      page: 1,
    });
    expect(result.availableExperts).toBeNull();
    expect(result.cases?.items).toEqual([]);
    expect(result.metrics).not.toBeNull();
  });
  it('uses fresh, idle workspace experts for discovery and requests', () => {
    const now = new Date('2026-09-28T10:00:00Z');
    const where = availableExpertWhere('workspace-a', 'operator-a', now);
    expect(where).toMatchObject({
      workspaceId: 'workspace-a',
      role: 'EXPERT',
      userId: { not: 'operator-a' },
      user: { deletedAt: null },
      presence: {
        is: {
          status: 'ONLINE',
          currentLiveSessionId: null,
          lastSeenAt: { gt: new Date('2026-09-28T09:58:30Z') },
        },
      },
    });
  });
  it('excludes pending and accepted assignments from unassigned work', () => {
    const where = managerCaseFilters(
      scope,
      'workspace-a',
      new Date(),
    ).unassigned;
    expect(JSON.stringify(where)).toContain(
      '"none":{"member":{"role":"EXPERT"},"status":{"in":["PENDING","ACCEPTED","COMPLETED"]}}',
    );
  });
});
