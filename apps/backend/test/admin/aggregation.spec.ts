import { adminRange } from '../../src/admin/admin.dto';
import { AdminService, auditSelect } from '../../src/admin/admin.service';
import { UsersService } from '../../src/users/users.service';
import type { PrismaService } from '../../src/prisma/prisma.service';
import { Prisma } from '../../src/generated/prisma/client';
jest.mock('../../src/prisma/prisma.service', () => ({
  PrismaService: class {},
}));
function fixture() {
  const prisma = {
    workspace: {
      count: jest.fn().mockResolvedValue(2),
      findMany: jest.fn().mockResolvedValue([]),
      findUnique: jest.fn().mockResolvedValue(null),
    },
    user: {
      count: jest.fn().mockResolvedValue(4),
      findMany: jest.fn().mockResolvedValue([]),
    },
    clinicalCase: {
      count: jest.fn().mockResolvedValue(8),
      groupBy: jest.fn().mockResolvedValue([]),
    },
    liveSession: { count: jest.fn().mockResolvedValue(1) },
    scheduledCollaboration: { count: jest.fn().mockResolvedValue(2) },
    workspaceMember: {
      groupBy: jest.fn().mockResolvedValue([
        { role: 'EXPERT', _count: { _all: 3 } },
        { role: 'OWNER', _count: { _all: 2 } },
      ]),
    },
    auditLog: {
      findMany: jest.fn().mockResolvedValue([]),
      count: jest.fn().mockResolvedValue(0),
    },
    $queryRaw: jest.fn().mockResolvedValue([]),
    $transaction: jest.fn((items: Promise<unknown>[]) => Promise.all(items)),
  };
  return {
    prisma,
    service: new AdminService(prisma as unknown as PrismaService),
  };
}
describe('Platform aggregation and privacy', () => {
  it('uses bounded UTC dates and rejects invalid custom ranges', () => {
    const r = adminRange({ range: '7' }, new Date('2026-09-28T23:00:00Z'));
    expect(r.start.toISOString()).toBe('2026-09-22T00:00:00.000Z');
    expect(r.end.toISOString()).toBe('2026-09-29T00:00:00.000Z');
    expect(() =>
      adminRange({ range: 'custom', from: '2024-01-01', to: '2026-01-01' }),
    ).toThrow();
    expect(() =>
      adminRange({ range: 'custom', from: '2026-02-02', to: '2026-02-01' }),
    ).toThrow();
  });
  it('aggregates counts without loading clinical content and fills successful empty daily buckets', async () => {
    const f = fixture();
    const result = await f.service.dashboard({ range: '7' });
    expect(result.metrics?.activeCollaborations).toBe(3);
    expect(result.activity).toHaveLength(7);
    expect(result.activity?.every((d) => d.cases === 0)).toBe(true);
    expect(result.membershipRoleDistribution).toEqual([
      { label: 'EXPERT', count: 3 },
      { label: 'OWNER', count: 2 },
    ]);
    expect(f.prisma.$queryRaw).toHaveBeenCalled();
    const sql = (f.prisma.$queryRaw.mock.calls as [Prisma.Sql][])[0][0];
    expect(sql.strings.join('')).toContain('GROUP BY date');
    expect(sql.strings.join('')).not.toContain('patientReference');
  });
  it('keeps unavailable analytics distinct from zero and preserves independent metrics', async () => {
    const f = fixture();
    f.prisma.clinicalCase.groupBy.mockRejectedValue(new Error('failed'));
    const result = await f.service.dashboard({ range: '7' });
    expect(result.modalityDistribution).toBeNull();
    expect(result.topWorkspaces).toBeNull();
    expect(result.metrics?.totalCases).toBe(8);
  });
  it('selects only safe audit fields and paginates', async () => {
    const f = fixture();
    await f.service.audit({ range: '30', page: 2 });
    expect(Object.keys(auditSelect).sort()).toEqual([
      'action',
      'createdAt',
      'id',
      'user',
    ]);
    expect(f.prisma.auditLog.findMany).toHaveBeenCalledWith(
      expect.objectContaining({ take: 20, skip: 20, select: auditSelect }),
    );
  });
  it('filters role directories by memberships, not User.role, and selects no secrets', async () => {
    const f = fixture();
    await new UsersService(f.prisma as unknown as PrismaService).findAll({
      page: 1,
      limit: 20,
      membershipRole: 'EXPERT',
    });
    const args = (
      f.prisma.user.findMany.mock.calls as {
        where: unknown;
        select: Record<string, unknown>;
      }[][]
    )[0][0];
    expect(args.where).toMatchObject({
      workspaceMemberships: { some: { role: 'EXPERT' } },
    });
    expect(args.select).not.toHaveProperty('authAccounts');
    expect(args.select).not.toHaveProperty('emailVerificationToken');
    expect(args.select).toHaveProperty('_count');
  });
});
