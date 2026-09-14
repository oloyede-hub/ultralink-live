'use client';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { assignmentUrl } from '@/components/assign-case/assignment.api';
import { useEffect, useState } from 'react';
import { keepPreviousData, useQuery } from '@tanstack/react-query';
import { Plus } from 'lucide-react';
import { SectionHeader } from '@/components/shared/SectionHeader/section-header';
import { Card } from '@/components/shared/Card/card';
import { EmptyState } from '@/components/shared/EmptyState/empty-state';
import { LoadingSpinner } from '@/components/shared/LoadingSpinner/loading-spiner';
import { Button } from '@/components/ui/button';
import {
  caseListApi,
  caseTabs,
  initialCaseFilters,
  type CaseFilters,
  type CaseListItem,
} from '@/features/clinical-case/case-list.api';
import { useCasePermissions } from '@/features/clinical-case/use-case-permissions';
import { CaseFiltersBar } from './case-filters';
import { CasePagination } from './case-pagination';
import { CasesTable } from './cases-table';

function WorkspaceCases({
  workspaceId,
  canManage,
  canCreate,
}: {
  workspaceId: string;
  canManage: boolean;
  canCreate: boolean;
}) {
  const [filters, setFilters] = useState(initialCaseFilters);
  const [search, setSearch] = useState('');
  const router = useRouter();
  useEffect(() => {
    const timer = window.setTimeout(() => setSearch(filters.search), 400);
    return () => window.clearTimeout(timer);
  }, [filters.search]);
  const query = useQuery({
    queryKey: ['clinical-cases', workspaceId, { ...filters, search }],
    queryFn: ({ signal }) => caseListApi.list(workspaceId, { ...filters, search }, signal),
    placeholderData: keepPreviousData,
    staleTime: 30_000,
  });
  const experts = useQuery({
    queryKey: ['case-experts', workspaceId],
    queryFn: () => caseListApi.experts(workspaceId),
  });
  const update = (patch: Partial<CaseFilters>) =>
    setFilters((previous) => ({ ...previous, ...patch, page: 1 }));
  return (
    <div className="mx-auto w-full max-w-screen-2xl space-y-6 pb-8">
      <SectionHeader
        title="Clinical Cases"
        description="Manage and collaborate on your clinical cases. Create new cases, assign experts, and track progress."
        action={
          canCreate && (
            <Button asChild leftIcon={<Plus />}>
              <Link href="/dashboard/create-case">Create Clinical Case</Link>
            </Button>
          )
        }
      />
      <div className="flex gap-2 overflow-x-auto" role="tablist" aria-label="Clinical case status">
        {caseTabs.map(([key, label]) => (
          <Button
            key={key}
            type="button"
            role="tab"
            tabIndex={filters.tab === key ? 0 : -1}
            onKeyDown={(event) => {
              if (!['ArrowLeft', 'ArrowRight', 'Home', 'End'].includes(event.key)) return;
              event.preventDefault();
              const index = caseTabs.findIndex(([tab]) => tab === key);
              const next =
                event.key === 'Home'
                  ? 0
                  : event.key === 'End'
                    ? caseTabs.length - 1
                    : (index + (event.key === 'ArrowRight' ? 1 : -1) + caseTabs.length) %
                      caseTabs.length;
              update({ tab: caseTabs[next][0] });
              document.getElementById(`case-tab-${caseTabs[next][0]}`)?.focus();
            }}
            aria-selected={filters.tab === key}
            aria-controls="case-list-panel"
            id={`case-tab-${key}`}
            variant="ghost"
            className={
              'shrink-0 rounded-b-none border-b-2 shadow-none transition-colors hover:scale-100 active:scale-100 ' +
              (filters.tab === key
                ? 'border-b-primary bg-primary/10 text-primary'
                : 'border-b-transparent bg-muted/60 text-muted-foreground')
            }
            onClick={() => update({ tab: key })}
          >
            {label}
            {query.data ? ` (${query.data.counts[key] || 0})` : ''}
          </Button>
        ))}
      </div>
      <CaseFiltersBar
        filters={filters}
        experts={experts.data || []}
        onChange={update}
        onClear={() => setFilters(initialCaseFilters)}
      />
      {experts.isError && (
        <p role="alert" className="text-sm text-destructive">
          Expert filters could not be loaded.{' '}
          <Button variant="link" onClick={() => void experts.refetch()}>
            Try again
          </Button>
        </p>
      )}
      <section
        id="case-list-panel"
        role="tabpanel"
        aria-labelledby={`case-tab-${filters.tab}`}
        aria-busy={query.isFetching}
      >
        <p
          role="status"
          aria-live="polite"
          className="h-6 text-right text-xs text-muted-foreground"
        >
          {query.isFetching && !query.isPending ? 'Updating cases…' : ''}
        </p>
        {query.isPending ? (
          <Card
            variant="outline"
            className="flex min-h-96 items-center justify-center gap-3 rounded-lg"
          >
            <LoadingSpinner />
            <span className="text-sm text-muted-foreground">Loading clinical cases...</span>
          </Card>
        ) : query.isError ? (
          <EmptyState
            title="Unable to load cases"
            description="Check your connection and selected filters."
            action={<Button onClick={() => void query.refetch()}>Try again</Button>}
          />
        ) : (
          <>
            <Card variant="outline" className="min-h-96 rounded-lg">
              {query.data.items.length ? (
                <CasesTable
                  items={query.data.items}
                  canManage={canManage}
                  canSchedule={canCreate}
                  order={filters.order}
                  onSort={() => update({ order: filters.order === 'desc' ? 'asc' : 'desc' })}
                  onAssign={(item: CaseListItem) =>
                    router.push(assignmentUrl(item.id, workspaceId))
                  }
                />
              ) : (
                <EmptyState
                  title="No clinical cases found"
                  description="Try adjusting your filters, or create a case to get started."
                  action={
                    <Button variant="outline" onClick={() => setFilters(initialCaseFilters)}>
                      Reset filters
                    </Button>
                  }
                />
              )}
            </Card>
            <CasePagination
              page={query.data.page}
              pageSize={query.data.pageSize}
              disabled={query.isPlaceholderData}
              total={query.data.total}
              onPage={(page) => setFilters((previous) => ({ ...previous, page }))}
              onPageSize={(pageSize) => update({ pageSize })}
            />
          </>
        )}
      </section>
    </div>
  );
}

export function ClinicalCasesPage() {
  const { workspaceId, canManage, canCreate } = useCasePermissions();
  if (!workspaceId)
    return (
      <EmptyState
        title="Choose a workspace"
        description="Select a workspace from the sidebar to view its clinical cases."
      />
    );
  return (
    <WorkspaceCases
      key={workspaceId}
      workspaceId={workspaceId}
      canManage={canManage}
      canCreate={canCreate}
    />
  );
}
