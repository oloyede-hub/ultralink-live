import { ForbiddenException } from '@nestjs/common';
import {
  analyticsRange,
  percentageChange,
  AnalyticsQuery,
} from './analytics.dto';
import { AnalyticsService } from './analytics.service';
import type { PrismaService } from '../prisma/prisma.service';
import type { ClinicalCaseAccessService } from '../auth/clinical-case-access.service';
jest.mock('../prisma/prisma.service', () => ({ PrismaService: class {} }));
jest.mock('../auth/clinical-case-access.service', () => ({
  ClinicalCaseAccessService: class {},
}));

describe('Analytics dates and comparison', () => {
  it.each([7, 30, 90])(
    'uses an inclusive %i-day UTC range and equal prior interval',
    (days) => {
      const r = analyticsRange(
        { range: String(days), page: 1 } as AnalyticsQuery,
        new Date('2026-04-30T23:59:00Z'),
      );
      expect(r.end.toISOString()).toBe('2026-05-01T00:00:00.000Z');
      expect(r.end.getTime() - r.start.getTime()).toBe(days * 86400000);
      expect(r.start.getTime() - r.previousStart.getTime()).toBe(
        days * 86400000,
      );
      expect(r.step).toBe(days > 31 ? 7 : 1);
    },
  );
  it.each([
    ['2026-02-30', '2026-03-01'],
    ['2026-04-02', '2026-04-01'],
    ['2025-01-01', '2026-04-01'],
    ['not-a-date', '2026-04-01'],
    ['2026-04-01T00:00:00Z', '2026-04-02'],
  ])('rejects invalid range %s – %s', (from, to) => {
    expect(() =>
      analyticsRange({ range: 'custom', from, to, page: 1 }),
    ).toThrow();
  });
  it('supports a single day and leap dates, and rejects invalid pages', () => {
    expect(
      analyticsRange({
        range: 'custom',
        from: '2024-02-29',
        to: '2024-02-29',
        page: 1,
      }).days,
    ).toBe(1);
    expect(() => analyticsRange({ range: '30', page: 0 })).toThrow();
  });
  it('never invents growth from a zero baseline', () => {
    expect(percentageChange(10, 0)).toBeNull();
    expect(percentageChange(0, 0)).toBeNull();
    expect(percentageChange(12, 10)).toBe(20);
    expect(percentageChange(0, 10)).toBe(-100);
    expect(percentageChange(2, 3)).toBe(-33.3);
  });
});

describe('Analytics membership enforcement', () => {
  it('rejects missing membership, including a global administrator without membership', async () => {
    const prisma = {
      workspaceMember: { findUnique: jest.fn().mockResolvedValue(null) },
      $queryRaw: jest.fn(),
    };
    const service = new AnalyticsService(
      prisma as unknown as PrismaService,
      {} as ClinicalCaseAccessService,
    );
    await expect(
      service.summary('workspace-b', 'owner-of-workspace-a', {
        range: '30',
        page: 1,
      }),
    ).rejects.toThrow(ForbiddenException);
    expect(prisma.workspaceMember.findUnique).toHaveBeenCalledWith({
      where: {
        workspaceId_userId: {
          workspaceId: 'workspace-b',
          userId: 'owner-of-workspace-a',
        },
      },
      select: { id: true, role: true },
    });
    expect(prisma.$queryRaw).not.toHaveBeenCalled();
  });
});
