'use client';
import { useEffect, useState } from 'react';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { StatusBadge } from '@/components/shared/StatusBadge/status-badge';
import { DashboardSection, SectionState, QuietState } from '../dashboard-section';
import { WorkspaceList, PlatformActivityFeed } from './platform-lists';
import { useAdminQuery } from './use-admin-query';
import { utcDate, auditLabel, type WorkspaceSummary, type ActivityEvent } from './admin.types';
function useDirectorySearch() {
  const [search, setSearch] = useState(''),
    [query, setQuery] = useState(''),
    [page, setPage] = useState(1);
  useEffect(() => {
    const timer = window.setTimeout(() => setQuery(search.trim()), 350);
    return () => window.clearTimeout(timer);
  }, [search]);
  return {
    search,
    query,
    page,
    setPage,
    onSearch: (value: string) => {
      setSearch(value);
      setPage(1);
    },
  };
}
function Pagination({
  page,
  pageSize,
  total,
  busy,
  onPage,
}: {
  page: number;
  pageSize: number;
  total: number;
  busy: boolean;
  onPage: (page: number) => void;
}) {
  return (
    <div className="mt-5 flex items-center justify-between gap-3">
      <Button variant="outline" disabled={busy || page <= 1} onClick={() => onPage(page - 1)}>
        Previous
      </Button>
      <span className="text-xs text-muted-foreground">
        Page {page} / {total} records
      </span>
      <Button
        variant="outline"
        disabled={busy || page * pageSize >= total}
        onClick={() => onPage(page + 1)}
      >
        Next
      </Button>
    </div>
  );
}
export function AdminWorkspaces() {
  const state = useDirectorySearch();
  const query = useAdminQuery<{ items: WorkspaceSummary[]; total: number; pageSize: number }>(
    '/admin/workspaces',
    { search: state.query, page: state.page },
  );
  return (
    <div className="mx-auto max-w-screen-xl space-y-5">
      <h1 className="text-2xl font-semibold">Workspaces</h1>
      <p className="text-sm text-muted-foreground">
        Administrative summaries across the platform. Clinical content remains in authorized
        clinical workflows.
      </p>
      <Input
        aria-label="Search workspaces"
        placeholder="Search workspaces by name"
        value={state.search}
        onChange={(e) => state.onSearch(e.target.value)}
      />
      <DashboardSection title="Platform Workspaces">
        <SectionState
          loading={query.isPending}
          failed={query.isError}
          retry={() => void query.refetch()}
          rows={5}
        >
          {query.data && (
            <>
              <WorkspaceList items={query.data.items} />
              <Pagination
                page={state.page}
                pageSize={query.data.pageSize}
                total={query.data.total}
                busy={query.isFetching}
                onPage={state.setPage}
              />
            </>
          )}
        </SectionState>
      </DashboardSection>
    </div>
  );
}
interface UserRow {
  id: string;
  firstName: string;
  lastName: string;
  email: string;
  role: string;
  emailVerified: boolean;
  createdAt: string;
  _count: { workspaceMemberships: number };
}
function UserDirectory({ role }: { role: string }) {
  const state = useDirectorySearch();
  const query = useAdminQuery<{ data: UserRow[]; meta: { total: number; limit: number } }>(
    '/users',
    { page: state.page, limit: 20, search: state.query, membershipRole: role || undefined },
  );
  return (
    <div className="mx-auto max-w-screen-xl space-y-5">
      <h1 className="text-2xl font-semibold">
        {role
          ? { EXPERT: 'Experts', OPERATOR: 'Operators', MANAGER: 'Managers', OWNER: 'Owners' }[role]
          : 'Users'}
      </h1>
      <p className="text-sm text-muted-foreground">
        {role
          ? `Users with at least one ${role.toLowerCase()} workspace membership. People can appear in more than one role directory.`
          : 'Current platform accounts. Workspace membership counts may include multiple roles.'}
      </p>
      <Input
        aria-label="Search users"
        placeholder="Search by name or email"
        value={state.search}
        onChange={(e) => state.onSearch(e.target.value)}
      />
      <DashboardSection title="User Directory">
        <SectionState
          loading={query.isPending}
          failed={query.isError}
          retry={() => void query.refetch()}
          rows={5}
        >
          {query.data && (
            <>
              {query.data.data.length ? (
                <ul className="divide-y divide-border">
                  {query.data.data.map((user) => (
                    <li
                      key={user.id}
                      className="flex flex-col justify-between gap-3 py-4 sm:flex-row"
                    >
                      <div className="min-w-0">
                        <p className="font-medium">
                          {user.firstName} {user.lastName}
                        </p>
                        <p className="mt-1 break-all text-sm text-muted-foreground">{user.email}</p>
                        <p className="mt-1 text-xs text-muted-foreground">
                          {user._count.workspaceMemberships} workspace memberships / Registered{' '}
                          {utcDate(user.createdAt)}
                        </p>
                      </div>
                      <div className="flex items-start gap-2">
                        <StatusBadge
                          dot={false}
                          size="sm"
                          variant={user.emailVerified ? 'success' : 'warning'}
                        >
                          {user.emailVerified ? 'Email verified' : 'Email unverified'}
                        </StatusBadge>
                        {user.role === 'SUPER_ADMIN' && (
                          <StatusBadge dot={false} size="sm" variant="primary">
                            Super Admin
                          </StatusBadge>
                        )}
                      </div>
                    </li>
                  ))}
                </ul>
              ) : (
                <QuietState>No users match this search.</QuietState>
              )}
              <Pagination
                page={state.page}
                pageSize={query.data.meta.limit}
                total={query.data.meta.total}
                busy={query.isFetching}
                onPage={state.setPage}
              />
            </>
          )}
        </SectionState>
      </DashboardSection>
    </div>
  );
}
export function AdminUsers() {
  const params = useSearchParams();
  const role = params.get('role') || '';
  const valid = ['EXPERT', 'OPERATOR', 'MANAGER', 'OWNER'].includes(role) ? role : '';
  return <UserDirectory key={valid} role={valid} />;
}
const actions = [
  'LIVE_SESSION_EVENT',
  'LOGIN_SUCCESS',
  'LOGIN_FAILED',
  'LOGOUT',
  'TOKEN_REFRESH',
  'PASSWORD_CHANGED',
  'PASSWORD_RESET_REQUESTED',
  'PASSWORD_RESET_COMPLETED',
  'EMAIL_VERIFIED',
  'GOOGLE_LOGIN',
  'SESSION_REVOKED',
  'SESSION_REVOKED_ALL',
  'ACCOUNT_LOCKED',
  'REFRESH_TOKEN_REUSE',
];
export function AdminAuditLogs() {
  const state = useDirectorySearch();
  const [action, setAction] = useState(''),
    [range, setRange] = useState('30');
  const query = useAdminQuery<{ items: ActivityEvent[]; total: number; pageSize: number }>(
    '/admin/audit-logs',
    { page: state.page, search: state.query, action: action || undefined, range },
  );
  return (
    <div className="mx-auto max-w-screen-xl space-y-5">
      <h1 className="text-2xl font-semibold">Audit Logs</h1>
      <p className="text-sm text-muted-foreground">
        Recorded authentication and live-session events. Raw metadata, network identifiers and
        clinical content are omitted.
      </p>
      <div className="flex flex-wrap gap-3">
        <Input
          className="max-w-sm"
          aria-label="Search audit actors"
          placeholder="Search actor name or email"
          value={state.search}
          onChange={(e) => state.onSearch(e.target.value)}
        />
        <select
          className="rounded-lg border border-border bg-card p-2 text-sm"
          aria-label="Audit event type"
          value={action}
          onChange={(e) => {
            setAction(e.target.value);
            state.setPage(1);
          }}
        >
          <option value="">All event types</option>
          {actions.map((a) => (
            <option key={a} value={a}>
              {auditLabel(a)}
            </option>
          ))}
        </select>
        <select
          className="rounded-lg border border-border bg-card p-2 text-sm"
          aria-label="Audit period"
          value={range}
          onChange={(e) => {
            setRange(e.target.value);
            state.setPage(1);
          }}
        >
          {['7', '30', '90'].map((r) => (
            <option key={r} value={r}>
              Last {r} days
            </option>
          ))}
        </select>
      </div>
      <DashboardSection title="Recorded Events">
        <SectionState
          loading={query.isPending}
          failed={query.isError}
          retry={() => void query.refetch()}
          rows={5}
        >
          {query.data && (
            <>
              <PlatformActivityFeed items={query.data.items} />
              <Pagination
                page={state.page}
                pageSize={query.data.pageSize}
                total={query.data.total}
                busy={query.isFetching}
                onPage={state.setPage}
              />
            </>
          )}
        </SectionState>
      </DashboardSection>
    </div>
  );
}
interface WorkspaceDetail {
  id: string;
  name: string;
  createdAt: string;
  owner: { firstName: string; lastName: string; email: string };
  members: number;
  cases: number;
  collaborations: number;
  roles: { role: string; count: number }[];
}
export function AdminWorkspaceDetail({ id }: { id: string }) {
  const query = useAdminQuery<WorkspaceDetail>(`/admin/workspaces/${id}`);
  return (
    <div className="mx-auto max-w-screen-lg space-y-5">
      <Link href="/admin/workspaces" className="text-sm text-primary">
        &larr; Workspaces
      </Link>
      <DashboardSection title="Workspace Administration">
        <SectionState
          loading={query.isPending}
          failed={query.isError}
          retry={() => void query.refetch()}
          rows={4}
        >
          {query.data && (
            <>
              <h1 className="text-2xl font-semibold">{query.data.name}</h1>
              <p className="mt-2 text-sm text-muted-foreground">
                Created {utcDate(query.data.createdAt)}
              </p>
              <p className="mt-3 text-sm">
                Owner: {query.data.owner.firstName} {query.data.owner.lastName}
              </p>
              <p className="text-sm text-muted-foreground">{query.data.owner.email}</p>
              <div className="my-5 grid gap-3 sm:grid-cols-3">
                {[
                  ['Members', query.data.members],
                  ['Clinical cases', query.data.cases],
                  ['Collaboration sessions', query.data.collaborations],
                ].map(([label, count]) => (
                  <div key={label} className="rounded-xl border border-primary/10 p-4">
                    <p className="text-xs text-muted-foreground">{label}</p>
                    <p className="mt-2 text-2xl font-semibold">{count}</p>
                  </div>
                ))}
              </div>
              <h2 className="font-semibold">Membership roles</h2>
              <ul className="mt-3 space-y-2">
                {query.data.roles.map((r) => (
                  <li key={r.role} className="flex justify-between text-sm">
                    <span>{auditLabel(r.role)}</span>
                    <span>{r.count}</span>
                  </li>
                ))}
              </ul>
              <p className="mt-5 text-xs text-muted-foreground">
                This administrative view contains counts and ownership details. It does not grant
                access to patient records, reports or clinical images.
              </p>
            </>
          )}
        </SectionState>
      </DashboardSection>
    </div>
  );
}
