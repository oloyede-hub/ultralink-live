export interface WorkspaceSummary {
  id: string;
  name: string;
  createdAt: string;
  members: number;
  cases: number;
  activeSessions: number;
}
export interface ActivityEvent {
  id: string;
  action: string;
  createdAt: string;
  actor: string | null;
}
export interface Distribution {
  label: string;
  count: number;
}
export interface ActivityDay {
  date: string;
  cases: number;
  collaborations: number;
  users: number;
  workspaces: number;
}
export interface AdminDashboardDto {
  generatedAt: string;
  range: { from: string; to: string; timezone: string };
  metrics: {
    totalWorkspaces: number;
    newWorkspaces: number;
    totalUsers: number;
    newUsers: number;
    totalCases: number;
    casesInPeriod: number;
    liveCollaborations: number;
    scheduledCollaborations: number;
    activeCollaborations: number;
  } | null;
  activity: ActivityDay[] | null;
  modalityDistribution: Distribution[] | null;
  recentWorkspaces: WorkspaceSummary[] | null;
  recentActivity: ActivityEvent[] | null;
  membershipRoleDistribution: Distribution[] | null;
  topWorkspaces: { id: string; name: string; count: number }[] | null;
}
export interface AdminRange {
  range: string;
  from?: string;
  to?: string;
}
export interface HealthDto {
  checkedAt: string;
  checks: { name: string; status: string; latencyMs?: number }[];
}
export const utcDate = (value: string) =>
  new Date(value).toLocaleDateString('en-GB', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    timeZone: 'UTC',
  });
export const utcTime = (value: string) =>
  new Date(value).toLocaleString('en-GB', {
    day: 'numeric',
    month: 'short',
    hour: '2-digit',
    minute: '2-digit',
    timeZone: 'UTC',
  });
export const auditLabel = (value: string) =>
  value
    .toLowerCase()
    .replaceAll('_', ' ')
    .replace(/^./, (s) => s.toUpperCase());
