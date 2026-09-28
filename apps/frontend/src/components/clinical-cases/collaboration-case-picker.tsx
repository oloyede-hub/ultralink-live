import Link from 'next/link';
import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { keepPreviousData, useQuery } from '@tanstack/react-query';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { EmptyState } from '@/components/shared/EmptyState/empty-state';
import { caseListApi, initialCaseFilters } from '@/features/clinical-case/case-list.api';

export function CollaborationCasePicker({
  workspaceId,
  action,
  onClose,
  expertId,
}: {
  workspaceId: string;
  action: 'schedule-collaboration' | 'request-live-expert' | 'assign';
  onClose: () => void;
  expertId?: string;
}) {
  const [search, setSearch] = useState(''),
    [page, setPage] = useState(1);
  const [querySearch, setQuerySearch] = useState('');
  useEffect(() => {
    const timer = window.setTimeout(() => setQuerySearch(search), 400);
    return () => window.clearTimeout(timer);
  }, [search]);
  const router = useRouter();
  const query = useQuery({
    queryKey: ['clinical-cases', workspaceId, 'collaboration-picker', querySearch, page],
    queryFn: ({ signal }) =>
      caseListApi.list(workspaceId, { ...initialCaseFilters, search: querySearch, page }, signal),
    placeholderData: keepPreviousData,
    staleTime: 30_000,
  });
  return (
    <Dialog
      open
      onOpenChange={(open) => {
        if (!open) onClose();
      }}
    >
      <DialogContent className="max-h-[85vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Choose a clinical case</DialogTitle>
          <DialogDescription>
            {action === 'schedule-collaboration'
              ? 'Select the case you want to schedule a collaboration for.'
              : action === 'assign'
                ? 'Select the case that needs an expert assignment.'
                : 'Select the case that needs a live expert.'}
          </DialogDescription>
        </DialogHeader>
        <Button asChild variant="outline">
          <Link href="/dashboard/create-case">Create new clinical case</Link>
        </Button>
        <Input
          aria-label="Search clinical cases"
          placeholder="Search by title or case ID"
          value={search}
          onChange={(e) => {
            setSearch(e.target.value);
            setPage(1);
          }}
        />
        {query.isPending ? (
          <p role="status">Loading cases...</p>
        ) : query.isError ? (
          <EmptyState
            title="Unable to load cases"
            description="Please try again."
            action={<Button onClick={() => void query.refetch()}>Try again</Button>}
          />
        ) : (
          <div className="space-y-2" aria-busy={query.isFetching}>
            {query.data.items.map((item) => (
              <Button
                key={item.id}
                variant="outline"
                className="h-auto w-full justify-start p-3 text-left"
                disabled={
                  query.isPlaceholderData || ['COMPLETED', 'CANCELLED'].includes(item.status)
                }
                onClick={() =>
                  router.push(
                    `/dashboard/cases/${item.id}/${action}?workspace=${workspaceId}${expertId ? `&expert=${encodeURIComponent(expertId)}` : ''}`,
                  )
                }
              >
                <span className="min-w-0">
                  <span className="block truncate font-semibold">{item.title}</span>
                  <span className="block text-xs text-muted-foreground">
                    {item.reference}
                    {['COMPLETED', 'CANCELLED'].includes(item.status) ? ' Closed' : ''}
                  </span>
                </span>
              </Button>
            ))}
            {!query.data.items.length && (
              <p className="py-6 text-center text-sm text-muted-foreground">
                No matching clinical cases.
              </p>
            )}
            <div className="flex items-center justify-between pt-2">
              <Button
                variant="outline"
                disabled={page <= 1 || query.isFetching}
                onClick={() => setPage(page - 1)}
              >
                Previous
              </Button>
              <span className="text-xs">Page {page}</span>
              <Button
                variant="outline"
                disabled={page * 10 >= query.data.total || query.isFetching}
                onClick={() => setPage(page + 1)}
              >
                Next
              </Button>
            </div>
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
}
