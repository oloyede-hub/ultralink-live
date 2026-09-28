import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { Button } from '@/components/ui/button';
import {
  caseHref,
  DashboardSection,
  dateTime,
  focusClass,
  SectionState,
} from '../dashboard-section';
import { AssignmentStatus, PriorityBadge } from './expert-case-presentation';
import { expertTabs, type ExpertSectionProps, type ExpertTab } from './expert-dashboard.types';

export function ExpertAssignedCases({
  workspaceId,
  data,
  loading,
  failed,
  retry,
  tab,
  page,
  onTab,
  onPage,
}: ExpertSectionProps & {
  tab: ExpertTab;
  page: number;
  onTab: (tab: ExpertTab) => void;
  onPage: (page: number) => void;
}) {
  const worklist = data?.assignedCases;
  const router = useRouter();
  return (
    <div id="expert-assigned-cases" className="min-w-0 xl:col-span-2">
      <DashboardSection title="My Assigned Cases" href="/dashboard/cases">
        <div role="tablist" aria-label="Assigned case status" className="mb-4 flex flex-wrap gap-2">
          {expertTabs.map(([key, label], index) => (
            <button
              key={key}
              id={`expert-tab-${key}`}
              role="tab"
              aria-selected={tab === key}
              aria-controls="expert-worklist-panel"
              tabIndex={tab === key ? 0 : -1}
              onClick={() => onTab(key)}
              onKeyDown={(event) => {
                if (!['ArrowLeft', 'ArrowRight', 'Home', 'End'].includes(event.key)) return;
                event.preventDefault();
                const next =
                  event.key === 'Home'
                    ? 0
                    : event.key === 'End'
                      ? expertTabs.length - 1
                      : (index + (event.key === 'ArrowRight' ? 1 : -1) + expertTabs.length) %
                        expertTabs.length;
                onTab(expertTabs[next][0]);
                document.getElementById(`expert-tab-${expertTabs[next][0]}`)?.focus();
              }}
              className={`rounded-lg px-3 py-2 text-xs font-medium ${focusClass} ${tab === key ? 'bg-primary/10 text-primary' : 'bg-muted text-muted-foreground'}`}
            >
              {label}
              {worklist ? ` (${worklist.counts[key]})` : ''}
            </button>
          ))}
        </div>
        <div
          id="expert-worklist-panel"
          role="tabpanel"
          aria-labelledby={`expert-tab-${tab}`}
          aria-busy={loading}
        >
          <SectionState
            loading={loading}
            failed={failed || worklist === null}
            retry={retry}
            rows={5}
          >
            {worklist?.items.length ? (
              <>
                <div className="hidden 2xl:block">
                  <Table>
                    <TableHeader className="bg-muted/60">
                      <TableRow>
                        {[
                          'Case',
                          'Examination',
                          'Patient Reference',
                          'Facility',
                          'Priority',
                          'Status',
                          'Assigned (WAT)',
                        ].map((label) => (
                          <TableHead key={label} className="text-[11px]">
                            {label}
                          </TableHead>
                        ))}
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {worklist.items.map((item) => (
                        <TableRow
                          key={item.id}
                          className="cursor-pointer"
                          onClick={() => router.push(caseHref(workspaceId, item.id))}
                        >
                          <TableCell>
                            <Link
                              href={caseHref(workspaceId, item.id)}
                              className={`rounded text-xs font-semibold text-primary ${focusClass}`}
                            >
                              {item.reference || 'View case'}
                            </Link>
                          </TableCell>
                          <TableCell className="max-w-36 whitespace-normal text-xs">
                            {item.examination}
                          </TableCell>
                          <TableCell className="text-xs">
                            {item.patientReference || 'Not provided'}
                          </TableCell>
                          <TableCell className="max-w-32 whitespace-normal text-xs">
                            {item.workspaceName}
                          </TableCell>
                          <TableCell>
                            <PriorityBadge priority={item.priority} />
                          </TableCell>
                          <TableCell>
                            <AssignmentStatus item={item} />
                          </TableCell>
                          <TableCell className="text-xs text-muted-foreground">
                            {dateTime(item.assignedAt)}
                          </TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                </div>
                <ul className="divide-y divide-border 2xl:hidden">
                  {worklist.items.map((item) => (
                    <li key={item.id}>
                      <Link
                        href={caseHref(workspaceId, item.id)}
                        className={`block rounded-lg py-3 hover:bg-primary/5 ${focusClass}`}
                      >
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <span className="text-sm font-semibold">
                            {item.reference || 'Clinical case'}
                          </span>
                          <AssignmentStatus item={item} />
                        </div>
                        <p className="mt-1 text-sm">{item.examination}</p>
                        <dl className="mt-2 grid grid-cols-2 gap-3 text-xs text-muted-foreground">
                          <div>
                            <dt>Patient reference</dt>
                            <dd className="mt-1 text-foreground">
                              {item.patientReference || 'Not provided'}
                            </dd>
                          </div>
                          <div>
                            <dt>Facility</dt>
                            <dd className="mt-1 text-foreground">{item.workspaceName}</dd>
                          </div>
                          <div>
                            <dt>Priority</dt>
                            <dd className="mt-1">
                              <PriorityBadge priority={item.priority} />
                            </dd>
                          </div>
                          <div>
                            <dt>Assigned (WAT)</dt>
                            <dd className="mt-1 text-foreground">{dateTime(item.assignedAt)}</dd>
                          </div>
                        </dl>
                      </Link>
                    </li>
                  ))}
                </ul>
              </>
            ) : (
              <p className="py-6 text-sm text-muted-foreground">
                {tab === 'all'
                  ? 'No cases are currently assigned to you.'
                  : 'No assignments match this filter.'}
              </p>
            )}
          </SectionState>
        </div>
        {worklist && (worklist.total > worklist.pageSize || page > 1) && (
          <div className="mt-4 flex items-center justify-between gap-3">
            <Button
              size="sm"
              variant="outline"
              disabled={loading || page <= 1}
              onClick={() => onPage(page - 1)}
            >
              Previous
            </Button>
            <p className="text-xs text-muted-foreground">
              Page {page} &middot; {worklist.total} assignments
            </p>
            <Button
              size="sm"
              variant="outline"
              disabled={loading || page * worklist.pageSize >= worklist.total}
              onClick={() => onPage(page + 1)}
            >
              Next
            </Button>
          </div>
        )}
      </DashboardSection>
    </div>
  );
}
