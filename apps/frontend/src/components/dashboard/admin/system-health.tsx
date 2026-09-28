import { StatusBadge } from '@/components/shared/StatusBadge/status-badge';
import { DashboardSection, SectionState } from '../dashboard-section';
import { useAdminQuery } from './use-admin-query';
import { utcTime, type HealthDto } from './admin.types';
export function SystemHealth() {
  const query = useAdminQuery<HealthDto>('/admin/system-health');
  return (
    <DashboardSection title="System Health">
      <SectionState
        loading={query.isPending}
        failed={query.isError}
        retry={() => void query.refetch()}
        rows={5}
      >
        {query.data && (
          <>
            <ul className="divide-y divide-border">
              {query.data.checks.map((check) => (
                <li
                  key={check.name}
                  className="flex flex-wrap items-center justify-between gap-2 py-2.5 text-xs"
                >
                  <span>{check.name}</span>
                  <div className="flex items-center gap-2">
                    <StatusBadge
                      size="sm"
                      variant={
                        ['Reachable', 'Responding', 'Initialized'].includes(check.status)
                          ? 'success'
                          : check.status === 'Unavailable'
                            ? 'danger'
                            : 'warning'
                      }
                    >
                      {check.status}
                    </StatusBadge>
                    {check.latencyMs !== undefined && (
                      <span className="text-muted-foreground">{check.latencyMs} ms</span>
                    )}
                  </div>
                </li>
              ))}
            </ul>
            <p className="mt-3 text-xs leading-5 text-muted-foreground">
              Checked {utcTime(query.data.checkedAt)} UTC. API response and gateway initialization
              are local checks; they do not verify end-to-end connectivity.
            </p>
          </>
        )}
      </SectionState>
    </DashboardSection>
  );
}
