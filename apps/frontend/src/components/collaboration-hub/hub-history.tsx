import Link from 'next/link';
import { useState } from 'react';
import { History } from 'lucide-react';
import { Card } from '@/components/shared/Card/card';
import { EmptyState } from '@/components/shared/EmptyState/empty-state';
import { Button } from '@/components/ui/button';
import {
  Table,
  TableHeader,
  TableHead,
  TableBody,
  TableRow,
  TableCell,
} from '@/components/ui/table';
import { watTime } from '@/features/live-collaboration/lib/collaboration.utils';
import { hubDate, type HubItem } from './hub.utils';
import { useHubSection } from '@/features/live-collaboration/hooks/use-hub-section';
import { HubSkeleton, HubPagination } from './hub-section';
import { HubStatus, HubSessionCard } from './hub-session-card';
import { HubItemActions } from './hub-item-actions';
const duration = (item: HubItem) =>
  item.startsAt && item.endsAt
    ? Math.max(0, Math.round((Date.parse(item.endsAt) - Date.parse(item.startsAt)) / 60000)) +
      ' min'
    : '—';
export function HubHistory({ workspaceId, full = false }: { workspaceId: string; full?: boolean }) {
  const [page, setPage] = useState(1),
    query = useHubSection(workspaceId, 'recent', page);
  return (
    <Card className="p-4 sm:p-5">
      <header className="mb-4 flex items-center gap-2.5">
        <History className="size-4 text-primary" />
        <h2 className="flex-1 text-sm font-semibold">
          {full ? 'Session history' : 'Recent Sessions'}
        </h2>
        {!full && (
          <Button asChild size="sm" variant="link">
            <Link href="/dashboard/live-collaboration?view=history">View all</Link>
          </Button>
        )}
      </header>
      {query.isPending ? (
        <HubSkeleton rows={3} />
      ) : query.isError ? (
        <EmptyState
          title="Unable to load session history"
          description="Please try again."
          action={<Button onClick={() => void query.refetch()}>Retry</Button>}
        />
      ) : !query.data.items.length ? (
        <EmptyState
          className="border-0"
          title="No collaboration history yet"
          description="Your ended sessions will appear here."
        />
      ) : (
        <div aria-busy={query.isFetching}>
          <div className="hidden lg:block">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Date & time (WAT)</TableHead>
                  <TableHead>Case</TableHead>
                  <TableHead>Examination</TableHead>
                  <TableHead>Expert</TableHead>
                  <TableHead>Duration</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead>Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {query.data.items.map((item) => (
                  <TableRow key={item.id}>
                    <TableCell>
                      <span className="block text-xs">
                        {hubDate(item.startsAt || item.createdAt)}
                      </span>
                      <span className="text-xs text-muted-foreground">
                        {watTime(item.startsAt || item.createdAt)}
                      </span>
                    </TableCell>
                    <TableCell className="text-xs">{item.caseReference}</TableCell>
                    <TableCell className="max-w-44 whitespace-normal text-xs">
                      {item.examination}
                    </TableCell>
                    <TableCell className="max-w-44 whitespace-normal text-xs">
                      {item.experts.map((e) => e.name).join(', ') || '—'}
                    </TableCell>
                    <TableCell className="text-xs">{duration(item)}</TableCell>
                    <TableCell>
                      <HubStatus item={item} />
                    </TableCell>
                    <TableCell>
                      <HubItemActions item={item} />
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
          <div className="grid gap-3 sm:grid-cols-2 lg:hidden">
            {query.data.items.map((item) => (
              <div key={item.id}>
                <HubSessionCard item={item} />
                <p className="mt-2 text-xs text-muted-foreground">
                  {hubDate(item.startsAt || item.createdAt)} · {duration(item)}
                </p>
              </div>
            ))}
          </div>
          <HubPagination data={query.data} busy={query.isFetching} onPage={setPage} />
        </div>
      )}
    </Card>
  );
}
