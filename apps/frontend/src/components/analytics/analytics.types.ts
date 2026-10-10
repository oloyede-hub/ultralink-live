export interface AnalyticsPoint {
  date: string;
  consultations: number;
  completed: number;
  experts: number;
  duration: number;
  averageDuration: number;
  casesCreated: number;
  casesAssigned: number;
  casesCompleted: number;
}
export interface AnalyticsMetric {
  key: string;
  label: string;
  value: number;
  previous: number;
  change: number | null;
  unit: 'count' | 'minutes';
  definition: string;
  seriesKey: keyof AnalyticsPoint;
}
export interface AnalyticsPerson {
  id: string;
  name: string;
  consultations: number;
  completed: number;
  minutes: number;
  cases: number;
  lastActivity: string | null;
}
export interface AnalyticsDto {
  scope: 'workspace' | 'personal';
  role: string;
  from: string;
  to: string;
  timezone: 'UTC';
  granularity: 'daily' | 'weekly';
  metrics: AnalyticsMetric[];
  series: AnalyticsPoint[];
  statuses: { status: string; count: number }[];
  cases: { created: number; assigned: number; completed: number; active: number; awaiting: number };
  experts: { items: AnalyticsPerson[]; total: number };
  operators: { items: AnalyticsPerson[]; total: number };
  page: number;
  pageSize: number;
  recent: {
    id: string;
    kind: string;
    at: string;
    caseId: string;
    reference: string | null;
    href: string | null;
  }[];
  upcoming: { count: number; nextAt: string | null };
  durationCoverage: { measured: number; excluded: number };
}
export interface AnalyticsFilter {
  range: '7' | '30' | '90' | 'custom';
  from?: string;
  to?: string;
  page: number;
}
