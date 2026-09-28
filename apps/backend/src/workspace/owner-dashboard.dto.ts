export interface DashboardCase {
  id: string;
  reference: string | null;
  examination: string;
  patientReference: string | null;
  operator: string | null;
  expert: string | null;
  status: string;
  priority: string;
  createdAt: string;
}

export interface OwnerDashboardDto {
  generatedAt: string;
  timezone: string;
  metrics: {
    openCases: number;
    highPriorityCases: number;
    liveSessions: number;
    scheduledSessions: number;
    awaitingExpert: number;
    todaysCases: number;
    todaysCompletedCases: number;
  } | null;
  activeCollaborations:
    (DashboardCase & { sessionId: string; startedAt: string | null })[] | null;
  attentionCases: (DashboardCase & { reason: string; since: string })[] | null;
  todaysSchedule:
    | (DashboardCase & {
        collaborationId: string;
        startsAt: string;
        scheduleStatus: string;
      })[]
    | null;
  recentCases: DashboardCase[] | null;
  teamSummary: {
    experts: number;
    operators: number;
    managers: number;
    total: number;
  } | null;
}
