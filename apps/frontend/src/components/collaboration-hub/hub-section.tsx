import { useState, type ReactNode } from 'react';
import { Card } from '@/components/shared/Card/card';
import { EmptyState } from '@/components/shared/EmptyState/empty-state';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import type { HubPage, HubSectionName } from './hub.utils';
import { useHubSection } from '@/features/live-collaboration/hooks/use-hub-section';
import { HubSessionCard } from './hub-session-card';
export function HubSkeleton({ rows = 2 }: { rows?: number }) {
  return (
    <div role="status" aria-label="Loading collaborations" className="space-y-3 py-2">
      {Array.from({ length: rows }, (_, i) => (
        <div
          key={i}
          aria-hidden="true"
          className="space-y-3 rounded-lg border border-border p-4 motion-safe:animate-pulse"
        >
          <div className="h-3 w-2/3 rounded bg-muted" />
          <div className="h-3 w-1/2 rounded bg-muted" />
          <div className="h-7 rounded bg-muted" />
        </div>
      ))}
    </div>
  );
}
export function HubPagination({
  data,
  busy,
  onPage,
}: {
  data: HubPage;
  busy: boolean;
  onPage: (page: number) => void;
}) {
  if (data.total <= data.pageSize && data.page === 1) return null;
  return (
    <nav
      aria-label="Collaboration results pages"
      className="mt-4 flex items-center justify-between gap-2"
    >
      <Button
        size="sm"
        variant="outline"
        disabled={data.page <= 1 || busy}
        onClick={() => onPage(data.page - 1)}
      >
        Previous
      </Button>
      <span className="text-xs text-muted-foreground">
        {data.page} / {Math.max(data.page, Math.ceil(data.total / data.pageSize))}
      </span>
      <Button
        size="sm"
        variant="outline"
        disabled={data.page * data.pageSize >= data.total || busy}
        onClick={() => onPage(data.page + 1)}
      >
        Next
      </Button>
    </nav>
  );
}
const empty = {
  active: [
    'No active collaborations',
    'When you start or join a live collaboration, it will appear here.',
  ],
  upcoming: [
    'No upcoming collaborations',
    'Schedule a session with an expert when you need support later.',
  ],
  requests: ['No pending requests', 'New requests and recent responses will appear here.'],
  recent: ['No collaboration history yet', 'Your ended sessions will appear here.'],
};
export function HubSection({
  workspaceId,
  section,
  title,
  icon,
  emptyAction,
}: {
  workspaceId: string;
  section: HubSectionName;
  title: string;
  icon: ReactNode;
  emptyAction?: ReactNode;
}) {
  const [page, setPage] = useState(1),
    query = useHubSection(workspaceId, section, page);
  return (
    <Card className="flex h-full flex-col p-4 sm:p-5">
      <header className="mb-4 flex items-center gap-2.5">
        <span className="text-primary">{icon}</span>
        <h2 className="flex-1 text-sm font-semibold">{title}</h2>
        {query.data && !query.isError && (
          <Badge variant="ghost" size="sm">
            {query.data.total}
          </Badge>
        )}
      </header>
      <div className="flex-1 space-y-3" aria-busy={query.isFetching}>
        {query.isPending ? (
          <HubSkeleton />
        ) : query.isError ? (
          <EmptyState
            className="px-3 py-8"
            title="Unable to load collaborations"
            description="Please try again."
            action={
              <Button variant="outline" size="sm" onClick={() => void query.refetch()}>
                Retry
              </Button>
            }
          />
        ) : query.data.items.length ? (
          query.data.items.map((item) => <HubSessionCard key={item.kind + item.id} item={item} />)
        ) : (
          <EmptyState
            className="border-0 px-2 py-8"
            title={empty[section][0]}
            description={empty[section][1]}
            action={emptyAction}
          />
        )}
      </div>
      {query.data && !query.isError && (
        <HubPagination data={query.data} busy={query.isFetching} onPage={setPage} />
      )}
    </Card>
  );
}
