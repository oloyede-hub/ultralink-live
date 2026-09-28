import {
  Table,
  TableHeader,
  TableHead,
  TableBody,
  TableRow,
  TableCell,
} from '@/components/ui/table';
import Link from 'next/link';
import { ChevronRight } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { StatusBadge } from '@/components/shared/StatusBadge/status-badge';
import {
  caseHref,
  ClinicalStatus,
  DashboardSection,
  dateTime,
  focusClass,
  QuietState,
  SectionState,
} from './dashboard-section';
import { PriorityBadge } from './priority-badge';
export interface WorklistCase {
  id: string;
  reference: string | null;
  examination: string;
  patientReference: string | null;
  status: string;
  priority: string;
  modality?: string;
  clinicalQuestion?: string | null;
  operator?: string | null;
  expert?: string | null;
  createdAt?: string;
  updatedAt?: string;
  awaitingExpert?: boolean;
  scheduledAt?: string | null;
  unassigned?: boolean;
}
export function DashboardWorklist<T extends string>({
  title,
  workspaceId,
  worklist,
  loading,
  failed,
  retry,
  tabs,
  tab,
  page,
  onTab,
  onPage,
  assignment = false,
}: {
  title: string;
  workspaceId: string;
  worklist?: {
    items: WorklistCase[];
    total: number;
    pageSize: number;
    counts: Record<T, number>;
  } | null;
  loading: boolean;
  failed: boolean;
  retry: () => void;
  tabs: readonly (readonly [T, string])[];
  tab: T;
  page: number;
  onTab: (tab: T) => void;
  onPage: (page: number) => void;
  assignment?: boolean;
}) {
  const prefix = assignment ? 'manager' : 'operator';
  return (
    <DashboardSection title={title} href="/dashboard/cases">
      <div role="tablist" aria-label={`${title} filters`} className="mb-4 flex flex-wrap gap-2">
        {tabs.map(([key, label], index) => (
          <button
            key={key}
            role="tab"
            id={`${prefix}-tab-${key}`}
            aria-selected={tab === key}
            aria-controls={`${prefix}-panel`}
            tabIndex={tab === key ? 0 : -1}
            onClick={() => onTab(key)}
            onKeyDown={(event) => {
              if (!['ArrowLeft', 'ArrowRight', 'Home', 'End'].includes(event.key)) return;
              event.preventDefault();
              const next =
                event.key === 'Home'
                  ? 0
                  : event.key === 'End'
                    ? tabs.length - 1
                    : (index + (event.key === 'ArrowRight' ? 1 : -1) + tabs.length) % tabs.length;
              onTab(tabs[next][0]);
              document.getElementById(`${prefix}-tab-${tabs[next][0]}`)?.focus();
            }}
            className={`rounded-lg px-3 py-2 text-xs font-medium ${focusClass} ${tab === key ? 'bg-primary/10 text-primary' : 'bg-muted text-muted-foreground'}`}
          >
            {label}
            {worklist ? ` (${worklist.counts[key]})` : ''}
          </button>
        ))}
      </div>
      <div
        id={`${prefix}-panel`}
        role="tabpanel"
        aria-labelledby={`${prefix}-tab-${tab}`}
        aria-busy={loading}
      >
        <SectionState loading={loading} failed={failed || worklist === null} retry={retry} rows={5}>
          {worklist?.items.length ? (
            <>
              {assignment && (
                <div className="hidden 2xl:block">
                  <Table>
                    <TableHeader className="bg-muted/60">
                      <TableRow>
                        {[
                          'Case',
                          'Examination',
                          'Patient Reference',
                          'Operator',
                          'Expert',
                          'Priority',
                          'Status',
                          'Created (WAT)',
                        ].map((label) => (
                          <TableHead key={label} className="text-[11px]">
                            {label}
                          </TableHead>
                        ))}
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {worklist.items.map((item) => (
                        <TableRow key={item.id}>
                          <TableCell>
                            <Link
                              className={`text-xs font-semibold text-primary ${focusClass}`}
                              href={caseHref(workspaceId, item.id)}
                            >
                              {item.reference || 'Clinical case'}
                            </Link>
                          </TableCell>
                          <TableCell className="max-w-36 whitespace-normal text-xs">
                            {item.examination}
                          </TableCell>
                          <TableCell className="text-xs">
                            {item.patientReference || 'Not provided'}
                          </TableCell>
                          <TableCell className="max-w-28 whitespace-normal text-xs">
                            {item.operator || 'Unassigned'}
                          </TableCell>
                          <TableCell className="max-w-28 whitespace-normal text-xs">
                            {item.expert || 'Unassigned'}
                            {item.unassigned && (
                              <Link
                                className={`mt-1 block text-primary ${focusClass}`}
                                href={`/dashboard/cases/${item.id}/assign?workspace=${workspaceId}`}
                              >
                                Assign Expert
                              </Link>
                            )}
                          </TableCell>
                          <TableCell>
                            <PriorityBadge priority={item.priority} />
                          </TableCell>
                          <TableCell>
                            <ClinicalStatus status={item.status} />
                          </TableCell>
                          <TableCell className="text-xs text-muted-foreground">
                            {item.createdAt ? dateTime(item.createdAt) : ''}
                          </TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                </div>
              )}
              <ul className={`space-y-2 ${assignment ? '2xl:hidden' : ''}`}>
                {worklist.items.map((item) => (
                  <li key={item.id} className="rounded-xl border border-primary/10">
                    <Link
                      href={caseHref(workspaceId, item.id)}
                      className={`flex items-start gap-3 rounded-xl p-3 hover:bg-primary/5 ${focusClass}`}
                    >
                      {!assignment && (
                        <span
                          aria-label="Examination modality"
                          className="flex size-12 shrink-0 items-center justify-center rounded-lg border border-primary/10 bg-primary/5 text-xs font-semibold text-primary"
                        >
                          {item.modality}
                        </span>
                      )}
                      <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <p className="text-sm font-semibold">
                            {item.reference || 'Clinical case'}
                          </p>
                          <PriorityBadge priority={item.priority} />
                        </div>
                        <p className="mt-1 text-sm">{item.examination}</p>
                        <p className="mt-1 text-xs text-muted-foreground">
                          Patient reference: {item.patientReference || 'Not provided'}
                        </p>
                        {item.clinicalQuestion && (
                          <p className="mt-1 line-clamp-2 text-xs text-muted-foreground">
                            {item.clinicalQuestion}
                          </p>
                        )}
                        {assignment && (
                          <p className="mt-1 text-xs text-muted-foreground">
                            {item.operator || 'Operator unassigned'} &rarr;{' '}
                            {item.expert || 'Expert unassigned'}
                          </p>
                        )}
                        <div className="mt-2 flex flex-wrap gap-2">
                          <ClinicalStatus status={item.status} />
                          {item.awaitingExpert && (
                            <StatusBadge dot={false} size="sm" variant="warning">
                              Awaiting Expert
                            </StatusBadge>
                          )}
                          {item.scheduledAt && (
                            <StatusBadge dot={false} size="sm" variant="primary">
                              Scheduled
                            </StatusBadge>
                          )}
                          {item.unassigned && (
                            <StatusBadge dot={false} size="sm" variant="warning">
                              Unassigned
                            </StatusBadge>
                          )}
                        </div>
                        <p className="mt-2 text-xs text-muted-foreground">
                          {item.scheduledAt
                            ? `Scheduled ${dateTime(item.scheduledAt)}`
                            : item.createdAt
                              ? `Created ${dateTime(item.createdAt)}`
                              : item.updatedAt
                                ? `Updated ${dateTime(item.updatedAt)}`
                                : ''}{' '}
                          WAT
                        </p>
                      </div>
                      <ChevronRight aria-hidden className="size-4 shrink-0 text-muted-foreground" />
                    </Link>
                    {assignment && item.unassigned && (
                      <div className="px-3 pb-3">
                        <Button asChild size="sm" variant="outline">
                          <Link
                            href={`/dashboard/cases/${item.id}/assign?workspace=${workspaceId}`}
                          >
                            Assign Expert
                          </Link>
                        </Button>
                      </div>
                    )}
                  </li>
                ))}
              </ul>
            </>
          ) : (
            <QuietState>
              <p>
                {tab === 'unassigned'
                  ? 'All current cases have been assigned.'
                  : tab === 'awaiting'
                    ? 'No cases are waiting for an expert.'
                    : tab === 'all'
                      ? 'No clinical cases yet.'
                      : 'No cases match this filter.'}
              </p>
              <Button asChild variant="outline">
                <Link href="/dashboard/create-case">Create Clinical Case</Link>
              </Button>
            </QuietState>
          )}
          {worklist && (worklist.total > worklist.pageSize || page > 1) && (
            <div className="mt-4 flex items-center justify-between gap-2">
              <Button
                variant="outline"
                size="sm"
                disabled={page <= 1 || loading}
                onClick={() => onPage(page - 1)}
              >
                Previous
              </Button>
              <span className="text-xs text-muted-foreground">
                Page {page} &middot; {worklist.total} cases
              </span>
              <Button
                variant="outline"
                size="sm"
                disabled={page * worklist.pageSize >= worklist.total || loading}
                onClick={() => onPage(page + 1)}
              >
                Next
              </Button>
            </div>
          )}
        </SectionState>
      </div>
    </DashboardSection>
  );
}
