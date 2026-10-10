import { ForbiddenException, Injectable } from '@nestjs/common';
import { Prisma } from '../generated/prisma/client';
import { PrismaService } from '../prisma/prisma.service';
import { ClinicalCaseAccessService } from '../auth/clinical-case-access.service';
import {
  AnalyticsDto,
  AnalyticsPerson,
  AnalyticsPoint,
  AnalyticsQuery,
  analyticsRange,
  percentageChange,
} from './analytics.dto';

type Totals = {
  consultations: number;
  completed: number;
  experts: number;
  duration: number;
  averageDuration: number;
  measured: number;
  casesCreated: number;
};
type PersonRow = AnalyticsPerson & { total: number };
const iso = (date: Date) => date.toISOString().slice(0, 10);

@Injectable()
export class AnalyticsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly access: ClinicalCaseAccessService,
  ) {}

  async summary(
    workspaceId: string,
    userId: string,
    query: AnalyticsQuery,
  ): Promise<AnalyticsDto> {
    const range = analyticsRange(query);
    // Deliberately require membership even though WorkspaceGuard lets super admins bypass it.
    // Platform reporting remains behind the separate /admin endpoints.
    const member = await this.prisma.workspaceMember.findUnique({
      where: { workspaceId_userId: { workspaceId, userId } },
      select: { id: true, role: true },
    });
    if (
      !member ||
      !['OWNER', 'MANAGER', 'EXPERT', 'OPERATOR'].includes(member.role)
    )
      throw new ForbiddenException(
        'An active workspace membership is required for analytics.',
      );
    const wide = member.role === 'OWNER' || member.role === 'MANAGER';
    const expert = member.role === 'EXPERT';
    const { start, end, previousStart, step } = range;
    const page = query.page || 1;
    const limit = 10;
    const offset = (page - 1) * limit;
    const period = (column: Prisma.Sql, a = start, b = end) =>
      Prisma.sql`${column} >= ${a.toISOString()}::timestamp AND ${column} < ${b.toISOString()}::timestamp`;
    const joined = Prisma.sql`EXISTS (SELECT 1 FROM "LiveParticipant" p WHERE p."liveSessionId"=s.id AND p."memberId"=${member.id}::uuid AND p."joinedAt" IS NOT NULL)`;
    const sessionScope = wide
      ? Prisma.sql`TRUE`
      : expert
        ? joined
        : Prisma.sql`(s."startedById"=${userId}::uuid OR ${joined})`;
    const assignment = Prisma.sql`EXISTS (SELECT 1 FROM "ClinicalCaseAssignment" a WHERE a."clinicalCaseId"=c.id AND a."memberId"=${member.id}::uuid AND a.status IN ('PENDING','ACCEPTED','COMPLETED'))`;
    const caseScope = wide
      ? Prisma.sql`TRUE`
      : expert
        ? assignment
        : Prisma.sql`(c."createdById"=${userId}::uuid OR ${assignment})`;
    const event = expert
      ? Prisma.sql`(SELECT p."joinedAt" FROM "LiveParticipant" p WHERE p."liveSessionId"=s.id AND p."memberId"=${member.id}::uuid)`
      : Prisma.sql`s."createdAt"`;
    // Keep one row per session/case; participant joins never multiply consultations.
    const base = Prisma.sql`WITH cases AS (
      SELECT c.id,c."createdById",c.reference,c.status,c."createdAt",c."closedAt" FROM "ClinicalCase" c WHERE c."workspaceId"=${workspaceId}::uuid AND ${caseScope}
    ), sessions AS (
      SELECT s.id,s."clinicalCaseId",s."startedById",s.status,s."createdAt",s."endedAt", ${event} AS "eventAt",
        CASE WHEN s.status='ENDED' AND s."startedAt" IS NOT NULL AND s."endedAt">=s."startedAt"
          THEN EXTRACT(EPOCH FROM (s."endedAt"-s."startedAt"))/60.0 ELSE NULL END AS minutes
      FROM "LiveSession" s JOIN "ClinicalCase" c ON c.id=s."clinicalCaseId"
      WHERE c."workspaceId"=${workspaceId}::uuid AND ${sessionScope}
        AND (s."createdAt">=${previousStart.toISOString()}::timestamp OR s."endedAt">=${previousStart.toISOString()}::timestamp
          OR EXISTS (SELECT 1 FROM "LiveParticipant" p WHERE p."liveSessionId"=s.id AND p."joinedAt">=${previousStart.toISOString()}::timestamp))
    )`;
    const totals = (a: Date, b: Date) => Prisma.sql`${base} SELECT
      (COUNT(*) FILTER (WHERE ${period(Prisma.sql`s."eventAt"`, a, b)}))::int AS consultations,
      (COUNT(*) FILTER (WHERE s.status='ENDED' AND ${period(Prisma.sql`s."endedAt"`, a, b)}))::int AS completed,
      COALESCE(SUM(s.minutes) FILTER (WHERE ${period(Prisma.sql`s."endedAt"`, a, b)}),0)::float8 AS duration,
      COALESCE(AVG(s.minutes) FILTER (WHERE ${period(Prisma.sql`s."endedAt"`, a, b)}),0)::float8 AS "averageDuration",
      (COUNT(s.minutes) FILTER (WHERE ${period(Prisma.sql`s."endedAt"`, a, b)}))::int AS measured,
      (SELECT COUNT(DISTINCT p."memberId")::int FROM "LiveParticipant" p JOIN sessions x ON x.id=p."liveSessionId"
        JOIN "WorkspaceMember" m ON m.id=p."memberId" WHERE m."workspaceId"=${workspaceId}::uuid AND p.role='EXPERT'
        AND ${wide ? Prisma.sql`TRUE` : Prisma.sql`p."memberId"=${member.id}::uuid`} AND ${period(Prisma.sql`p."joinedAt"`, a, b)}) AS experts,
      (SELECT COUNT(*)::int FROM cases c WHERE ${period(Prisma.sql`c."createdAt"`, a, b)} ${member.role === 'OPERATOR' ? Prisma.sql`AND c."createdById"=${userId}::uuid` : Prisma.empty}) AS "casesCreated"
      FROM sessions s`;
    const bucket = (column: Prisma.Sql) =>
      Prisma.sql`(${start.toISOString()}::timestamp + floor(EXTRACT(EPOCH FROM (${column}-${start.toISOString()}::timestamp))/(${step}*86400))*(${step}*INTERVAL '1 day'))`;
    const personScope = wide
      ? Prisma.sql`TRUE`
      : Prisma.sql`m.id=${member.id}::uuid`;
    const [
      currentRows,
      previousRows,
      series,
      statuses,
      caseRows,
      expertRows,
      operatorRows,
      recent,
      upcomingRows,
    ] = await this.prisma.$transaction(
      [
        this.prisma.$queryRaw<Totals[]>(totals(start, end)),
        this.prisma.$queryRaw<Totals[]>(totals(previousStart, start)),
        this.prisma.$queryRaw<AnalyticsPoint[]>(Prisma.sql`${base}, buckets AS (
        SELECT generate_series(${start.toISOString()}::timestamp, ${end.toISOString()}::timestamp-INTERVAL '1 day', ${step}*INTERVAL '1 day') AS date
      ), events AS (
        SELECT ${bucket(Prisma.sql`s."eventAt"`)} AS date, COUNT(*)::int consultations, 0::int completed, 0::float8 duration, 0::int measured, 0::int experts, 0::int "casesCreated", 0::int "casesAssigned", 0::int "casesCompleted"
        FROM sessions s WHERE ${period(Prisma.sql`s."eventAt"`)} GROUP BY 1
        UNION ALL SELECT ${bucket(Prisma.sql`s."endedAt"`)},0,COUNT(*)::int,COALESCE(SUM(minutes),0)::float8,COUNT(minutes)::int,0,0,0,0 FROM sessions s WHERE s.status='ENDED' AND ${period(Prisma.sql`s."endedAt"`)} GROUP BY 1
        UNION ALL SELECT ${bucket(Prisma.sql`p."joinedAt"`)},0,0,0,0,COUNT(DISTINCT p."memberId")::int,0,0,0 FROM "LiveParticipant" p JOIN sessions s ON s.id=p."liveSessionId" JOIN "WorkspaceMember" m ON m.id=p."memberId" WHERE m."workspaceId"=${workspaceId}::uuid AND p.role='EXPERT' AND ${wide ? Prisma.sql`TRUE` : Prisma.sql`p."memberId"=${member.id}::uuid`} AND ${period(Prisma.sql`p."joinedAt"`)} GROUP BY 1
        UNION ALL SELECT ${bucket(Prisma.sql`c."createdAt"`)},0,0,0,0,0,COUNT(*)::int,0,0 FROM cases c WHERE ${period(Prisma.sql`c."createdAt"`)} ${member.role === 'OPERATOR' ? Prisma.sql`AND c."createdById"=${userId}::uuid` : Prisma.empty} GROUP BY 1
        UNION ALL SELECT ${bucket(Prisma.sql`a."assignedAt"`)},0,0,0,0,0,0,COUNT(DISTINCT a."clinicalCaseId")::int,0 FROM "ClinicalCaseAssignment" a JOIN cases c ON c.id=a."clinicalCaseId" WHERE ${period(Prisma.sql`a."assignedAt"`)} AND ${wide ? Prisma.sql`TRUE` : Prisma.sql`a."memberId"=${member.id}::uuid`} GROUP BY 1
        UNION ALL SELECT ${bucket(Prisma.sql`c."closedAt"`)},0,0,0,0,0,0,0,COUNT(*)::int FROM cases c WHERE c.status='COMPLETED' AND ${period(Prisma.sql`c."closedAt"`)} GROUP BY 1
      ) SELECT to_char(b.date,'YYYY-MM-DD') AS date,
        COALESCE(SUM(e.consultations),0)::int consultations,COALESCE(SUM(e.completed),0)::int completed,
        COALESCE(SUM(e.experts),0)::int experts,COALESCE(SUM(e.duration),0)::float8 duration,
        CASE WHEN SUM(e.measured)>0 THEN SUM(e.duration)/SUM(e.measured) ELSE 0 END::float8 AS "averageDuration",
        COALESCE(SUM(e."casesCreated"),0)::int AS "casesCreated",COALESCE(SUM(e."casesAssigned"),0)::int AS "casesAssigned",COALESCE(SUM(e."casesCompleted"),0)::int AS "casesCompleted"
        FROM buckets b LEFT JOIN events e ON e.date=b.date GROUP BY b.date ORDER BY b.date`),
        this.prisma.$queryRaw<{ status: string; count: number }[]>(
          Prisma.sql`${base} SELECT s.status::text status,COUNT(*)::int count FROM sessions s WHERE ${period(Prisma.sql`s."eventAt"`)} GROUP BY s.status`,
        ),
        this.prisma.$queryRaw<AnalyticsDto['cases'][]>(Prisma.sql`${base} SELECT
        (COUNT(*) FILTER (WHERE ${period(Prisma.sql`c."createdAt"`)}))::int created,
        (COUNT(*) FILTER (WHERE EXISTS (SELECT 1 FROM "ClinicalCaseAssignment" a WHERE a."clinicalCaseId"=c.id AND ${period(Prisma.sql`a."assignedAt"`)} AND ${wide ? Prisma.sql`TRUE` : Prisma.sql`a."memberId"=${member.id}::uuid`})))::int assigned,
        (COUNT(*) FILTER (WHERE c.status='COMPLETED' AND ${period(Prisma.sql`c."closedAt"`)}))::int completed,
        (COUNT(*) FILTER (WHERE ${period(Prisma.sql`c."createdAt"`)} AND c.status NOT IN ('COMPLETED','CANCELLED')))::int active,
        (COUNT(*) FILTER (WHERE ${period(Prisma.sql`c."createdAt"`)} AND c.status='OPEN' AND NOT EXISTS (SELECT 1 FROM "ClinicalCaseAssignment" a WHERE a."clinicalCaseId"=c.id AND a.status IN ('PENDING','ACCEPTED','COMPLETED'))))::int awaiting
        FROM cases c`),
        this.prisma.$queryRaw<PersonRow[]>(Prisma.sql`${base}, people AS (
        SELECT m.id,concat_ws(' ',u."firstName",u."lastName") name,
        COUNT(*) FILTER (WHERE ${period(Prisma.sql`p."joinedAt"`)})::int consultations,
        COUNT(*) FILTER (WHERE s.status='ENDED' AND ${period(Prisma.sql`s."endedAt"`)})::int completed,
        COALESCE(SUM(s.minutes) FILTER (WHERE ${period(Prisma.sql`s."endedAt"`)}),0)::float8 minutes,0::int cases,
        MAX(CASE WHEN ${period(Prisma.sql`s."endedAt"`)} THEN s."endedAt" ELSE p."joinedAt" END) AS "lastActivity"
        FROM "LiveParticipant" p JOIN sessions s ON s.id=p."liveSessionId" JOIN "WorkspaceMember" m ON m.id=p."memberId" JOIN "User" u ON u.id=m."userId"
        WHERE m."workspaceId"=${workspaceId}::uuid AND p.role='EXPERT' AND p."joinedAt" IS NOT NULL AND ${personScope}
          AND (${period(Prisma.sql`p."joinedAt"`)} OR (s.status='ENDED' AND ${period(Prisma.sql`s."endedAt"`)})) GROUP BY m.id,u.id
      ) SELECT page.*,t.total FROM (SELECT COUNT(*)::int total FROM people) t LEFT JOIN LATERAL (SELECT * FROM people ORDER BY consultations DESC,id LIMIT ${limit} OFFSET ${offset}) page ON TRUE`),
        this.prisma.$queryRaw<PersonRow[]>(Prisma.sql`${base}, session_work AS (
          SELECT s."startedById" AS "userId",
            COUNT(*) FILTER (WHERE ${period(Prisma.sql`s."createdAt"`)})::int consultations,
            COUNT(*) FILTER (WHERE s.status='ENDED' AND ${period(Prisma.sql`s."endedAt"`)})::int completed,
            MAX(GREATEST(CASE WHEN ${period(Prisma.sql`s."createdAt"`)} THEN s."createdAt" END, CASE WHEN ${period(Prisma.sql`s."endedAt"`)} THEN s."endedAt" END)) AS "lastActivity"
          FROM sessions s WHERE ${period(Prisma.sql`s."createdAt"`)} OR ${period(Prisma.sql`s."endedAt"`)} GROUP BY s."startedById"
        ), case_work AS (
          SELECT c."createdById" AS "userId",COUNT(*)::int cases,MAX(c."createdAt") AS "lastActivity"
          FROM cases c WHERE ${period(Prisma.sql`c."createdAt"`)} GROUP BY c."createdById"
        ), people AS (
          SELECT m.id,concat_ws(' ',u."firstName",u."lastName") name,
            COALESCE(sw.consultations,0)::int consultations,COALESCE(sw.completed,0)::int completed,
            0::float8 minutes,COALESCE(cw.cases,0)::int cases,GREATEST(sw."lastActivity",cw."lastActivity") AS "lastActivity"
          FROM "WorkspaceMember" m JOIN "User" u ON u.id=m."userId"
          LEFT JOIN session_work sw ON sw."userId"=m."userId" LEFT JOIN case_work cw ON cw."userId"=m."userId"
          WHERE m."workspaceId"=${workspaceId}::uuid AND m.role='OPERATOR' AND ${personScope}
        ) SELECT page.*,t.total FROM (SELECT COUNT(*)::int total FROM people WHERE "lastActivity" IS NOT NULL) t LEFT JOIN LATERAL (SELECT * FROM people WHERE "lastActivity" IS NOT NULL ORDER BY cases DESC,consultations DESC,id LIMIT ${limit} OFFSET ${offset}) page ON TRUE`),
        this.prisma.$queryRaw<
          AnalyticsDto['recent']
        >(Prisma.sql`${base}, events AS (
        SELECT c.id::text id,'Case created'::text kind,c."createdAt" at,c.id AS "caseId",c.reference FROM cases c WHERE ${period(Prisma.sql`c."createdAt"`)}
        UNION ALL SELECT s.id::text,'Consultation ended',s."endedAt",c.id,c.reference FROM sessions s JOIN "ClinicalCase" c ON c.id=s."clinicalCaseId" WHERE s.status='ENDED' AND ${period(Prisma.sql`s."endedAt"`)}
        UNION ALL SELECT s.id::text,${expert ? 'Joined consultation' : 'Consultation created'},s."eventAt",c.id,c.reference FROM sessions s JOIN "ClinicalCase" c ON c.id=s."clinicalCaseId" WHERE ${period(Prisma.sql`s."eventAt"`)}
      ) SELECT *,NULL::text href FROM events ORDER BY at DESC,id LIMIT 8`),
        this.prisma.$queryRaw<AnalyticsDto['upcoming'][]>(
          Prisma.sql`SELECT COUNT(*)::int count,MIN(sc."startsAt") AS "nextAt" FROM "ScheduledCollaboration" sc JOIN "ClinicalCase" c ON c.id=sc."clinicalCaseId" WHERE c."workspaceId"=${workspaceId}::uuid AND sc.status IN ('PENDING','ACCEPTED') AND sc."liveSessionId" IS NULL AND sc."startsAt">=${new Date().toISOString()}::timestamp AND ${period(Prisma.sql`sc."startsAt"`)} AND ${wide ? Prisma.sql`TRUE` : expert ? Prisma.sql`sc."expertMemberId"=${member.id}::uuid` : Prisma.sql`sc."requesterMemberId"=${member.id}::uuid`}`,
        ),
      ],
      { isolationLevel: 'RepeatableRead' },
    );
    const current = currentRows[0];
    const previous = previousRows[0];
    const metric = (
      key: keyof Totals,
      label: string,
      definition: string,
      seriesKey: keyof AnalyticsPoint,
      unit: 'count' | 'minutes' = 'count',
    ) => ({
      key,
      label,
      definition,
      seriesKey,
      unit,
      value: current[key],
      previous: previous[key],
      change: percentageChange(current[key], previous[key]),
    });
    const metrics = [
      metric(
        'consultations',
        expert ? 'Consultations attended' : 'Total consultations',
        expert
          ? 'Sessions you actually joined during this period.'
          : 'Sessions created during this period; personal views include sessions you initiated or joined.',
        'consultations',
      ),
      metric(
        'completed',
        'Completed consultations',
        'Sessions in ENDED status with an end timestamp in this period; this does not imply case completion.',
        'completed',
      ),
      wide
        ? metric(
            'experts',
            'Unique experts',
            'Distinct expert participants with an actual join timestamp in this period.',
            'experts',
          )
        : expert
          ? metric(
              'duration',
              'Consultation time',
              'Full duration of completed sessions you joined, not your individual time connected.',
              'duration',
              'minutes',
            )
          : metric(
              'casesCreated',
              'Cases created',
              'Cases you created during this period.',
              'casesCreated',
            ),
      metric(
        'averageDuration',
        'Avg. session duration',
        'Mean of completed sessions ending in this period with valid actual start and end timestamps.',
        'averageDuration',
        'minutes',
      ),
    ];
    // Case access can expire for experts after a session; only link to currently readable cases.
    const readable = wide
      ? null
      : await this.prisma.clinicalCase.findMany({
          where: {
            AND: [
              await this.access.scope(workspaceId, userId, 'clinicalCase:read'),
              { id: { in: recent.map((r) => r.caseId) } },
            ],
          },
          select: { id: true },
        });
    const readableIds = new Set(readable?.map((c) => c.id));
    return {
      scope: wide ? 'workspace' : 'personal',
      role: member.role,
      from: iso(start),
      to: iso(new Date(end.getTime() - 86400000)),
      timezone: 'UTC',
      granularity: step === 1 ? 'daily' : 'weekly',
      metrics,
      series,
      statuses: ['WAITING', 'ACTIVE', 'ENDED'].map((status) => ({
        status,
        count: statuses.find((r) => r.status === status)?.count || 0,
      })),
      cases: caseRows[0],
      experts: {
        items: expertRows.filter((r) => r.id),
        total: expertRows[0]?.total || 0,
      },
      operators: {
        items: operatorRows.filter((r) => r.id),
        total: operatorRows[0]?.total || 0,
      },
      page,
      pageSize: limit,
      recent: recent.map((r) => ({
        ...r,
        href:
          wide || readableIds.has(r.caseId)
            ? `/dashboard/cases/${r.caseId}?workspaceId=${workspaceId}`
            : null,
      })),
      upcoming: upcomingRows[0],
      durationCoverage: {
        measured: current.measured,
        excluded: current.completed - current.measured,
      },
    };
  }
}
