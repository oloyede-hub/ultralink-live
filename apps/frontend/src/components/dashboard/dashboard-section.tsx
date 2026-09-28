import type { ReactNode } from 'react';
import Link from 'next/link';
import { ArrowRight } from 'lucide-react';
import { Card } from '@/components/shared/Card/card';
import { Button } from '@/components/ui/button';
import { StatusBadge } from '@/components/shared/StatusBadge/status-badge';
import { statusLabels } from '@/features/clinical-case/case-list.api';

export const caseHref = (workspaceId: string, id: string) =>
  `/dashboard/cases/${id}?workspace=${workspaceId}`;
export const focusClass =
  'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2';
export const dateTime = (date: string) =>
  new Date(date).toLocaleString('en-GB', {
    day: 'numeric',
    month: 'short',
    hour: '2-digit',
    minute: '2-digit',
    timeZone: 'Africa/Lagos',
  });

export function DashboardSection({
  title,
  href,
  linkLabel = 'View all',
  children,
  className = '',
}: {
  title: string;
  href?: string;
  linkLabel?: string;
  children: ReactNode;
  className?: string;
}) {
  return (
    <Card className={`min-w-0 border-primary/10 p-4 shadow-xs ${className}`}>
      <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
        <h2 className="text-base font-semibold tracking-tight">{title}</h2>
        {href && (
          <Link
            href={href}
            className={`flex items-center gap-1 rounded text-xs font-medium text-primary ${focusClass}`}
          >
            {linkLabel}
            <ArrowRight aria-hidden className="size-3.5" />
          </Link>
        )}
      </div>
      {children}
    </Card>
  );
}

export function SectionState({
  loading,
  failed,
  retry,
  children,
  rows = 3,
}: {
  loading: boolean;
  failed: boolean;
  retry: () => void;
  children: ReactNode;
  rows?: number;
}) {
  if (loading)
    return (
      <div role="status" aria-label="Loading dashboard section" className="space-y-3">
        {Array.from({ length: rows }, (_, index) => (
          <div
            key={index}
            className="h-16 animate-pulse rounded-xl bg-muted motion-reduce:animate-none"
          />
        ))}
      </div>
    );
  if (failed)
    return (
      <div role="alert" className="rounded-xl border border-border p-4 text-sm">
        <p className="text-muted-foreground">This section couldn&apos;t be loaded.</p>
        <Button variant="link" className="mt-2 h-auto p-0" onClick={retry}>
          Try again
        </Button>
      </div>
    );
  return children;
}

export function QuietState({ children }: { children: ReactNode }) {
  return (
    <div className="flex min-h-36 flex-col items-center justify-center gap-3 rounded-xl border border-dashed border-primary/15 bg-muted/25 p-5 text-center text-sm text-muted-foreground">
      {children}
    </div>
  );
}

export function ClinicalStatus({ status }: { status: string }) {
  return (
    <StatusBadge
      dot={status === 'LIVE'}
      size="sm"
      variant={
        ['LIVE', 'COMPLETED'].includes(status)
          ? 'success'
          : status === 'REPORTING'
            ? 'primary'
            : status === 'OPEN'
              ? 'warning'
              : 'neutral'
      }
    >
      {status === 'LIVE'
        ? 'Live'
        : status === 'COMPLETED'
          ? 'Completed'
          : statusLabels[status] || status}
    </StatusBadge>
  );
}

export function CasePeople({ item }: { item: { operator: string | null; expert: string | null } }) {
  return (
    <p className="mt-2 break-words text-xs leading-5 text-muted-foreground">
      {item.operator || 'Operator not assigned'} <span aria-label="with"> &rarr; </span>{' '}
      {item.expert || 'Expert not assigned'}
    </p>
  );
}
