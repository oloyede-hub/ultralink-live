/** Opt-in: ANALYTICS_TEST_DATABASE_URL. Uses TEMP tables and always rolls back.
 * No application tables, migrations or patient records are read or changed. */
import { Client } from 'pg';
import { AnalyticsService } from './analytics.service';
import type { PrismaService } from '../prisma/prisma.service';
import type { ClinicalCaseAccessService } from '../auth/clinical-case-access.service';
import { Prisma } from '../generated/prisma/client';
jest.mock('../prisma/prisma.service', () => ({ PrismaService: class {} }));
jest.mock('../auth/clinical-case-access.service', () => ({
  ClinicalCaseAccessService: class {},
}));

const integration = process.env.ANALYTICS_TEST_DATABASE_URL
  ? describe
  : describe.skip;
const id = (n: number) =>
  `00000000-0000-4000-8000-${String(n).padStart(12, '0')}`;
integration(
  'Analytics PostgreSQL aggregations (temporary fixtures only)',
  () => {
    let client: Client;
    let service: AnalyticsService;
    const query = {
      range: 'custom' as const,
      from: '2026-04-01',
      to: '2026-04-30',
      page: 1,
    };
    beforeAll(async () => {
      client = new Client({
        connectionString: process.env.ANALYTICS_TEST_DATABASE_URL,
        connectionTimeoutMillis: 5000,
      });
      await client.connect();
      await client.query('BEGIN');
      await client.query(`
      CREATE TEMP TABLE "User" (id uuid PRIMARY KEY,"firstName" text,"lastName" text);
      CREATE TEMP TABLE "WorkspaceMember" (id uuid PRIMARY KEY,"workspaceId" uuid,"userId" uuid,role text);
      CREATE TEMP TABLE "ClinicalCase" (id uuid PRIMARY KEY,"workspaceId" uuid,"createdById" uuid,reference text,status text,"createdAt" timestamp,"closedAt" timestamp);
      CREATE TEMP TABLE "LiveSession" (id uuid PRIMARY KEY,"clinicalCaseId" uuid,"startedById" uuid,status text,"createdAt" timestamp,"startedAt" timestamp,"endedAt" timestamp);
      CREATE TEMP TABLE "LiveParticipant" ("liveSessionId" uuid,"memberId" uuid,role text,"joinedAt" timestamp);
      CREATE TEMP TABLE "ClinicalCaseAssignment" ("clinicalCaseId" uuid,"memberId" uuid,status text,"assignedAt" timestamp);
      CREATE TEMP TABLE "ScheduledCollaboration" ("clinicalCaseId" uuid,"requesterMemberId" uuid,"expertMemberId" uuid,status text,"startsAt" timestamp,"liveSessionId" uuid);
    `);
      for (let n = 1; n <= 5; n++) {
        await client.query('INSERT INTO "User" VALUES($1,$2,$3)', [
          id(n),
          'Test',
          String(n),
        ]);
        await client.query(
          'INSERT INTO "WorkspaceMember" VALUES($1,$2,$3,$4)',
          [
            id(n + 10),
            id(n === 5 ? 101 : 100),
            id(n),
            ['OWNER', 'MANAGER', 'EXPERT', 'OPERATOR', 'OWNER'][n - 1],
          ],
        );
      }
      await client.query(
        `INSERT INTO "ClinicalCase" VALUES
      ($1,$2,$3,'TEST-A','COMPLETED','2026-04-02','2026-04-05'),
      ($4,$2,$3,'TEST-B','OPEN','2026-04-03',NULL),
      ($5,$6,$7,'OTHER-WORKSPACE','COMPLETED','2026-04-02','2026-04-05')`,
        [id(200), id(100), id(4), id(201), id(202), id(101), id(5)],
      );
      await client.query(
        `INSERT INTO "LiveSession" VALUES
      ($1,$2,$3,'ENDED','2026-04-02','2026-04-02 12:00','2026-04-02 12:20'),
      ($4,$2,$3,'ENDED','2026-04-03','2026-04-03 12:00','2026-04-03 12:40'),
      ($5,$2,$3,'ENDED','2026-04-04',NULL,'2026-04-04 12:20'),
      ($6,$2,$3,'ACTIVE','2026-04-05','2026-04-05 12:00',NULL),
      ($7,$2,$3,'ENDED','2026-03-31','2026-04-01 00:00','2026-04-01 00:10'),
      ($8,$2,$3,'WAITING','2026-05-01',NULL,NULL),
      ($9,$10,$11,'ENDED','2026-04-02','2026-04-02 12:00','2026-04-02 14:00'),
      ($12,$2,$3,'ENDED','2026-04-06','2026-04-06 13:00','2026-04-06 12:00')`,
        [
          id(300),
          id(200),
          id(4),
          id(301),
          id(302),
          id(303),
          id(304),
          id(305),
          id(306),
          id(202),
          id(5),
          id(307),
        ],
      );
      await client.query(
        `INSERT INTO "LiveParticipant" VALUES
      ($1,$2,'EXPERT','2026-04-02 12:00'),($3,$2,'EXPERT','2026-04-03 12:00'),
      ($4,$2,'EXPERT',NULL),($5,$2,'EXPERT',NULL)`,
        [id(300), id(13), id(301), id(302), id(303)],
      );
      await client.query(
        'INSERT INTO "ClinicalCaseAssignment" VALUES($1,$2,$3,$4)',
        [id(200), id(13), 'ACCEPTED', '2026-04-02'],
      );
      let pending = Promise.resolve();
      const prisma = {
        workspaceMember: {
          findUnique: async ({
            where,
          }: {
            where: {
              workspaceId_userId: { workspaceId: string; userId: string };
            };
          }) => {
            const { workspaceId, userId } = where.workspaceId_userId;
            const result = await client.query<{ id: string; role: string }>(
              'SELECT id,role FROM "WorkspaceMember" WHERE "workspaceId"=$1 AND "userId"=$2',
              [workspaceId, userId],
            );
            return result.rows[0] || null;
          },
        },
        clinicalCase: { findMany: () => Promise.resolve([{ id: id(200) }]) },
        $queryRaw: (sql: Prisma.Sql) => {
          const result = pending
            .then(() => client.query(sql.text, sql.values))
            .then((r) => r.rows as unknown[]);
          pending = result.then(() => undefined);
          return result;
        },
        $transaction: (queries: Promise<unknown>[]) => Promise.all(queries),
      };
      service = new AnalyticsService(
        prisma as unknown as PrismaService,
        {
          scope: () => Promise.resolve({ workspaceId: id(100) }),
        } as unknown as ClinicalCaseAccessService,
      );
    }, 15000);
    afterAll(async () => {
      if (client) {
        await client.query('ROLLBACK').catch(() => {});
        await client.end();
      }
    });
    const metric = (
      report: Awaited<ReturnType<AnalyticsService['summary']>>,
      key: string,
    ) => report.metrics.find((m) => m.key === key)?.value;
    it.each([1, 2])(
      'provides workspace scope for owner/manager user %i and isolates other workspaces',
      async (user) => {
        const result = await service.summary(id(100), id(user), query);
        expect(result.scope).toBe('workspace');
        expect(metric(result, 'consultations')).toBe(5);
        expect(metric(result, 'completed')).toBe(5);
        expect(metric(result, 'experts')).toBe(1);
        expect(metric(result, 'averageDuration')).toBeCloseTo(70 / 3);
        expect(result.durationCoverage).toEqual({ measured: 3, excluded: 2 });
        expect(result.statuses).toEqual([
          { status: 'WAITING', count: 0 },
          { status: 'ACTIVE', count: 1 },
          { status: 'ENDED', count: 4 },
        ]);
        expect(result.cases).toEqual({
          created: 2,
          assigned: 1,
          completed: 1,
          active: 1,
          awaiting: 1,
        });
        expect(result.series).toHaveLength(30);
        expect(
          result.series.reduce((sum, row) => sum + row.consultations, 0),
        ).toBe(5);
        expect(result.series.reduce((sum, row) => sum + row.completed, 0)).toBe(
          5,
        );
        expect(
          result.recent.every((row) => row.reference !== 'OTHER-WORKSPACE'),
        ).toBe(true);
        expect(result.experts.items[0].consultations).toBe(2);
        expect(result.experts.items[0].minutes).toBe(60);
        expect(result.operators.items[0].cases).toBe(2);
      },
    );
    it('counts only actual personal expert joins, not invitations or other experts', async () => {
      const result = await service.summary(id(100), id(3), query);
      expect(result.scope).toBe('personal');
      expect(metric(result, 'consultations')).toBe(2);
      expect(metric(result, 'completed')).toBe(2);
      expect(metric(result, 'duration')).toBe(60);
      expect(metric(result, 'averageDuration')).toBe(30);
      expect(result.experts.items.map((p) => p.id)).toEqual([id(13)]);
      expect(result.operators.items).toEqual([]);
    });
    it('limits operator workloads to the current membership and creator', async () => {
      const result = await service.summary(id(100), id(4), query);
      expect(result.scope).toBe('personal');
      expect(metric(result, 'casesCreated')).toBe(2);
      expect(result.experts.items).toEqual([]);
      expect(result.operators.items.map((p) => p.id)).toEqual([id(14)]);
    });
    it('returns zeros and complete empty UTC buckets without NaN or invented growth', async () => {
      const result = await service.summary(id(100), id(1), {
        ...query,
        from: '2025-01-01',
        to: '2025-01-07',
      });
      expect(
        result.metrics.every((m) => m.value === 0 && m.change === null),
      ).toBe(true);
      expect(result.series).toHaveLength(7);
      expect(
        result.series.every(
          (row) => row.consultations === 0 && row.averageDuration === 0,
        ),
      ).toBe(true);
      expect(result.experts.items).toEqual([]);
      expect(result.recent).toEqual([]);
    });
    it('filters both date boundaries and does not treat ended sessions as completed cases', async () => {
      const result = await service.summary(id(100), id(1), {
        ...query,
        from: '2026-04-02',
        to: '2026-04-02',
      });
      expect(metric(result, 'consultations')).toBe(1);
      expect(metric(result, 'completed')).toBe(1);
      expect(result.cases.completed).toBe(0);
      expect(result.series).toHaveLength(1);
    });
    it('uses the invited expert role in another workspace, even for an owner elsewhere', async () => {
      await client.query('SAVEPOINT invited_role');
      try {
        await client.query(
          'INSERT INTO "WorkspaceMember" VALUES($1,$2,$3,$4)',
          [id(18), id(101), id(1), 'EXPERT'],
        );
        await client.query(
          'INSERT INTO "LiveParticipant" VALUES($1,$2,$3,$4)',
          [id(306), id(18), 'EXPERT', '2026-04-02'],
        );
        const result = await service.summary(id(101), id(1), query);
        expect(result.scope).toBe('personal');
        expect(result.role).toBe('EXPERT');
        expect(metric(result, 'consultations')).toBe(1);
        expect(result.experts.items.map((r) => r.id)).toEqual([id(18)]);
        expect(result.operators.items).toEqual([]);
      } finally {
        await client.query('ROLLBACK TO SAVEPOINT invited_role');
      }
    });
    it('paginates distinct participants and keeps counts even on an empty requested page', async () => {
      await client.query('SAVEPOINT participant_pages');
      try {
        for (let n = 6; n < 18; n++) {
          await client.query('INSERT INTO "User" VALUES($1,$2,$3)', [
            id(n),
            'Test',
            String(n),
          ]);
          await client.query(
            'INSERT INTO "WorkspaceMember" VALUES($1,$2,$3,$4)',
            [id(n + 20), id(100), id(n), 'EXPERT'],
          );
          await client.query(
            'INSERT INTO "LiveParticipant" VALUES($1,$2,$3,$4)',
            [id(300), id(n + 20), 'EXPERT', '2026-04-02'],
          );
        }
        const second = await service.summary(id(100), id(1), {
          ...query,
          page: 2,
        });
        expect(metric(second, 'experts')).toBe(13);
        expect(second.experts.total).toBe(13);
        expect(second.experts.items).toHaveLength(3);
        const emptyPage = await service.summary(id(100), id(1), {
          ...query,
          page: 3,
        });
        expect(emptyPage.experts.total).toBe(13);
        expect(emptyPage.experts.items).toEqual([]);
        const personal = await service.summary(id(100), id(3), query);
        expect(personal.experts.items.map((r) => r.id)).toEqual([id(13)]);
      } finally {
        await client.query('ROLLBACK TO SAVEPOINT participant_pages');
      }
    });
    it('rejects cross-workspace access before querying analytics', async () => {
      await expect(service.summary(id(101), id(1), query)).rejects.toThrow(
        'membership',
      );
    });
  },
);
