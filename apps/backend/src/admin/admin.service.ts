import { Injectable, Logger, NotFoundException } from '@nestjs/common';
import { Prisma } from '../generated/prisma/client';
import { PrismaService } from '../prisma/prisma.service';
import { AdminListQuery, AdminRangeQuery, adminRange } from './admin.dto';
const workspaceSelect = {
  id: true,
  name: true,
  createdAt: true,
  _count: { select: { members: true, clinicalCases: true } },
} satisfies Prisma.WorkspaceSelect;
export const auditSelect = {
  id: true,
  action: true,
  createdAt: true,
  user: { select: { firstName: true, lastName: true } },
} satisfies Prisma.AuditLogSelect;
@Injectable()
export class AdminService {
  private readonly logger = new Logger(AdminService.name);
  constructor(private readonly prisma: PrismaService) {}
  private async section<T>(
    label: string,
    read: () => Promise<T>,
  ): Promise<T | null> {
    try {
      return await read();
    } catch {
      this.logger.warn('Platform dashboard ' + label + ' unavailable');
      return null;
    }
  }
  async workspaces(query: AdminListQuery, limit = 20) {
    const where: Prisma.WorkspaceWhereInput = query.search
      ? { name: { contains: query.search, mode: 'insensitive' } }
      : {};
    const [rows, total] = await this.prisma.$transaction([
      this.prisma.workspace.findMany({
        where,
        select: workspaceSelect,
        take: limit,
        skip: ((query.page || 1) - 1) * limit,
        orderBy: [{ createdAt: 'desc' }, { id: 'asc' }],
      }),
      this.prisma.workspace.count({ where }),
    ]);
    const ids = rows.map((r) => r.id);
    const active = ids.length
      ? await this.prisma.$queryRaw<{ workspaceId: string; count: bigint }[]>(
          Prisma.sql`SELECT c."workspaceId", COUNT(*)::bigint AS count FROM "LiveSession" s JOIN "ClinicalCase" c ON c.id=s."clinicalCaseId" WHERE s.status='ACTIVE' AND c."workspaceId" IN (${Prisma.join(ids.map((id) => Prisma.sql`${id}::uuid`))}) GROUP BY c."workspaceId"`,
        )
      : [];
    return {
      items: rows.map((r) => ({
        id: r.id,
        name: r.name,
        createdAt: r.createdAt,
        members: r._count.members,
        cases: r._count.clinicalCases,
        activeSessions: Number(
          active.find((a) => a.workspaceId === r.id)?.count || 0,
        ),
      })),
      total,
      page: query.page || 1,
      pageSize: limit,
    };
  }
  async workspace(id: string) {
    const row = await this.prisma.workspace.findUnique({
      where: { id },
      select: {
        ...workspaceSelect,
        owner: { select: { firstName: true, lastName: true, email: true } },
      },
    });
    if (!row) throw new NotFoundException('Workspace not found.');
    const [roles, sessions] = await Promise.all([
      this.prisma.workspaceMember.groupBy({
        by: ['role'],
        where: { workspaceId: id },
        _count: { _all: true },
      }),
      this.prisma.liveSession.count({
        where: { clinicalCase: { workspaceId: id } },
      }),
    ]);
    return {
      id: row.id,
      name: row.name,
      createdAt: row.createdAt,
      owner: row.owner,
      members: row._count.members,
      cases: row._count.clinicalCases,
      collaborations: sessions,
      roles: roles.map((r) => ({ role: r.role, count: r._count._all })),
    };
  }
  async audit(query: AdminListQuery, limit = 20) {
    const { start, end } = adminRange(query);
    const where: Prisma.AuditLogWhereInput = {
      createdAt: { gte: start, lt: end },
      ...(query.action ? { action: query.action } : {}),
      ...(query.userId ? { userId: query.userId } : {}),
      ...(query.workspaceId
        ? { metadata: { path: ['workspaceId'], equals: query.workspaceId } }
        : {}),
      ...(query.search
        ? {
            user: {
              OR: [
                { firstName: { contains: query.search, mode: 'insensitive' } },
                { lastName: { contains: query.search, mode: 'insensitive' } },
                { email: { contains: query.search, mode: 'insensitive' } },
              ],
            },
          }
        : {}),
    };
    const [items, total] = await this.prisma.$transaction([
      this.prisma.auditLog.findMany({
        where,
        select: auditSelect,
        take: limit,
        skip: ((query.page || 1) - 1) * limit,
        orderBy: [{ createdAt: 'desc' }, { id: 'asc' }],
      }),
      this.prisma.auditLog.count({ where }),
    ]);
    return {
      items: items.map((r) => ({
        id: r.id,
        action: r.action,
        createdAt: r.createdAt,
        actor: r.user ? [r.user.firstName, r.user.lastName].join(' ') : null,
      })),
      total,
      page: query.page || 1,
      pageSize: limit,
    };
  }
  async dashboard(query: AdminRangeQuery) {
    const now = new Date(),
      { start, end } = adminRange(query, now),
      createdAt = { gte: start, lt: end };
    const [
      metrics,
      activity,
      modalityDistribution,
      recentWorkspaces,
      recentActivity,
      membershipRoleDistribution,
      topWorkspaces,
    ] = await Promise.all([
      this.section('metrics', async () => {
        const [
          totalWorkspaces,
          newWorkspaces,
          totalUsers,
          newUsers,
          totalCases,
          casesInPeriod,
          liveCollaborations,
          scheduledCollaborations,
        ] = await this.prisma.$transaction([
          this.prisma.workspace.count(),
          this.prisma.workspace.count({ where: { createdAt } }),
          this.prisma.user.count({ where: { deletedAt: null } }),
          this.prisma.user.count({ where: { deletedAt: null, createdAt } }),
          this.prisma.clinicalCase.count(),
          this.prisma.clinicalCase.count({ where: { createdAt } }),
          this.prisma.liveSession.count({ where: { status: 'ACTIVE' } }),
          this.prisma.scheduledCollaboration.count({
            where: {
              status: 'ACCEPTED',
              endsAt: { gt: now },
              liveSessionId: null,
              clinicalCase: { status: { notIn: ['COMPLETED', 'CANCELLED'] } },
            },
          }),
        ]);
        return {
          totalWorkspaces,
          newWorkspaces,
          totalUsers,
          newUsers,
          totalCases,
          casesInPeriod,
          liveCollaborations,
          scheduledCollaborations,
          activeCollaborations: liveCollaborations + scheduledCollaborations,
        };
      }),
      this.section('activity', async () => {
        const rows = await this.prisma.$queryRaw<
          { date: string; kind: string; count: bigint }[]
        >(Prisma.sql`
     SELECT to_char("createdAt",'YYYY-MM-DD') AS date, 'cases' AS kind, COUNT(*)::bigint AS count FROM "ClinicalCase" WHERE "createdAt">=${start} AND "createdAt"<${end} GROUP BY date
     UNION ALL SELECT to_char("createdAt",'YYYY-MM-DD') AS date, 'collaborations' AS kind, COUNT(*)::bigint AS count FROM "LiveSession" WHERE "createdAt">=${start} AND "createdAt"<${end} GROUP BY date
     UNION ALL SELECT to_char("createdAt",'YYYY-MM-DD') AS date, 'users' AS kind, COUNT(*)::bigint AS count FROM "User" WHERE "deletedAt" IS NULL AND "createdAt">=${start} AND "createdAt"<${end} GROUP BY date
     UNION ALL SELECT to_char("createdAt",'YYYY-MM-DD') AS date, 'workspaces' AS kind, COUNT(*)::bigint AS count FROM "Workspace" WHERE "createdAt">=${start} AND "createdAt"<${end} GROUP BY date`);
        const days = [] as {
          date: string;
          cases: number;
          collaborations: number;
          users: number;
          workspaces: number;
        }[];
        for (let d = start.getTime(); d < end.getTime(); d += 86400000) {
          const date = new Date(d).toISOString().slice(0, 10);
          const count = (kind: string) =>
            Number(
              rows.find((r) => r.date === date && r.kind === kind)?.count || 0,
            );
          days.push({
            date,
            cases: count('cases'),
            collaborations: count('collaborations'),
            users: count('users'),
            workspaces: count('workspaces'),
          });
        }
        return days;
      }),
      this.section('modalities', async () =>
        (
          await this.prisma.clinicalCase.groupBy({
            by: ['modality'],
            where: { createdAt },
            _count: { _all: true },
          })
        ).map((r) => ({ label: r.modality, count: r._count._all })),
      ),
      this.section(
        'workspaces',
        async () =>
          (await this.workspaces({ page: 1, range: query.range }, 5)).items,
      ),
      this.section(
        'audit',
        async () => (await this.audit({ ...query, page: 1 }, 5)).items,
      ),
      this.section('memberships', async () =>
        (
          await this.prisma.workspaceMember.groupBy({
            by: ['role'],
            where: { user: { deletedAt: null } },
            _count: { _all: true },
          })
        ).map((r) => ({ label: r.role, count: r._count._all })),
      ),
      this.section('workspace activity', async () => {
        const groups = await this.prisma.clinicalCase.groupBy({
          by: ['workspaceId'],
          where: { createdAt },
          _count: { _all: true },
          orderBy: { _count: { workspaceId: 'desc' } },
          take: 5,
        });
        const workspaces = await this.prisma.workspace.findMany({
          where: { id: { in: groups.map((g) => g.workspaceId) } },
          select: { id: true, name: true },
        });
        return groups.map((g) => ({
          id: g.workspaceId,
          name:
            workspaces.find((w) => w.id === g.workspaceId)?.name || 'Workspace',
          count: g._count._all,
        }));
      }),
    ]);
    return {
      generatedAt: now,
      range: {
        from: start.toISOString().slice(0, 10),
        to: new Date(end.getTime() - 1).toISOString().slice(0, 10),
        timezone: 'UTC',
      },
      metrics,
      activity,
      modalityDistribution,
      recentWorkspaces,
      recentActivity,
      membershipRoleDistribution,
      topWorkspaces,
    };
  }
}
