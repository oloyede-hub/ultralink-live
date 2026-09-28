import type { ReactNode } from 'react';
import { Card } from '@/components/shared/Card/card';
import { SectionState } from './dashboard-section';

export function DashboardMetricCard({
  title,
  value,
  detail,
  icon,
  badge,
  help,
  attention,
  loading,
  failed,
  retry,
}: {
  title: string;
  value?: number;
  detail: string;
  icon: ReactNode;
  badge?: ReactNode;
  help?: string;
  attention?: boolean;
  loading: boolean;
  failed: boolean;
  retry: () => void;
}) {
  return (
    <Card title={help} className="border-primary/10 p-4 shadow-xs">
      <div className="flex items-start gap-4">
        <div
          className={`flex size-11 shrink-0 items-center justify-center rounded-xl border border-primary/10 ${attention ? 'bg-destructive/5 text-destructive' : 'bg-primary/5 text-primary'}`}
        >
          {icon}
        </div>
        <div className="min-w-0 flex-1">
          <h2 className="text-sm font-medium text-muted-foreground">{title}</h2>
          <SectionState loading={loading} failed={failed} retry={retry} rows={1}>
            <div className="mt-1 flex flex-wrap items-center gap-3">
              <p className="text-3xl font-semibold tracking-tight tabular-nums">{value}</p>
              {badge}
            </div>
            <p
              className={`mt-2 text-xs ${attention ? 'text-destructive' : 'text-muted-foreground'}`}
            >
              {detail}
            </p>
          </SectionState>
        </div>
      </div>
    </Card>
  );
}
