import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { Users, UserRound, UserRoundCog } from 'lucide-react';
import { Button } from '@/components/ui/button';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import type { OwnerDashboardDto } from './owner-dashboard.types';
import {
  caseHref,
  ClinicalStatus,
  DashboardSection,
  dateTime,
  focusClass,
  QuietState,
  SectionState,
} from './dashboard-section';

type Props = { data?: OwnerDashboardDto; loading: boolean; failed: boolean; retry: () => void };
export function RecentClinicalCases({ workspaceId, ...props }: Props & { workspaceId: string }) {
  const router = useRouter();
  const items = props.data?.recentCases;
  return (
    <DashboardSection
      title="Recent Clinical Cases"
      href="/dashboard/cases"
      className="xl:col-span-2"
    >
      <SectionState {...props} failed={props.failed || items === null} rows={5}>
        {items?.length ? (
          <>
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
                  {items.map((item) => (
                    <TableRow
                      key={item.id}
                      className="cursor-pointer"
                      onClick={() => router.push(caseHref(workspaceId, item.id))}
                    >
                      <TableCell>
                        <Link
                          className={`rounded text-xs font-semibold text-primary ${focusClass}`}
                          href={caseHref(workspaceId, item.id)}
                        >
                          {item.reference || 'View case'}
                        </Link>
                      </TableCell>
                      <TableCell className="max-w-40 whitespace-normal text-xs">
                        {item.examination}
                      </TableCell>
                      <TableCell className="text-xs">
                        {item.patientReference || 'Not provided'}
                      </TableCell>
                      <TableCell className="max-w-32 whitespace-normal text-xs">
                        {item.operator || 'Unassigned'}
                      </TableCell>
                      <TableCell className="max-w-32 whitespace-normal text-xs">
                        {item.expert || 'Unassigned'}
                      </TableCell>
                      <TableCell>
                        <ClinicalStatus status={item.status} />
                      </TableCell>
                      <TableCell className="text-xs text-muted-foreground">
                        {dateTime(item.createdAt)}
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
            <ul className="divide-y divide-border 2xl:hidden">
              {items.map((item) => (
                <li key={item.id}>
                  <Link
                    href={caseHref(workspaceId, item.id)}
                    className={`block rounded-lg py-3 hover:bg-primary/5 ${focusClass}`}
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="text-sm font-semibold">
                        {item.reference || 'Clinical case'}
                      </span>
                      <ClinicalStatus status={item.status} />
                    </div>
                    <p className="mt-1 text-sm">{item.examination}</p>
                    <dl className="mt-2 grid grid-cols-2 gap-2 text-xs text-muted-foreground">
                      <div>
                        <dt>Patient reference</dt>
                        <dd className="mt-0.5 text-foreground">
                          {item.patientReference || 'Not provided'}
                        </dd>
                      </div>
                      <div>
                        <dt>Created (WAT)</dt>
                        <dd className="mt-0.5 text-foreground">{dateTime(item.createdAt)}</dd>
                      </div>
                      <div>
                        <dt>Operator</dt>
                        <dd className="mt-0.5 text-foreground">{item.operator || 'Unassigned'}</dd>
                      </div>
                      <div>
                        <dt>Expert</dt>
                        <dd className="mt-0.5 text-foreground">{item.expert || 'Unassigned'}</dd>
                      </div>
                    </dl>
                  </Link>
                </li>
              ))}
            </ul>
          </>
        ) : (
          <QuietState>
            No clinical cases have been created yet.
            <Button asChild size="sm">
              <Link href="/dashboard/create-case">Create first case</Link>
            </Button>
          </QuietState>
        )}
      </SectionState>
    </DashboardSection>
  );
}

export function TeamOverview({
  onInvite,
  ...props
}: Omit<Props, 'data'> & { data?: Pick<OwnerDashboardDto, 'teamSummary'>; onInvite: () => void }) {
  const team = props.data?.teamSummary;
  const groups = [
    { label: 'Experts', value: team?.experts, Icon: Users },
    { label: 'Operators', value: team?.operators, Icon: UserRound },
    { label: 'Managers', value: team?.managers, Icon: UserRoundCog },
    { label: 'Total Members', value: team?.total, Icon: Users },
  ];
  return (
    <DashboardSection title="Team Overview">
      <SectionState {...props} failed={props.failed || team === null} rows={2}>
        {team?.total ? (
          <div className="grid grid-cols-2 gap-3">
            {groups.map(({ label, value, Icon }) => (
              <div
                key={label}
                className="flex flex-wrap items-center gap-3 rounded-xl border border-primary/10 p-3"
              >
                <Icon aria-hidden className="size-5 text-primary" />
                <div>
                  <p className="text-xs text-muted-foreground">{label}</p>
                  <p className="mt-1 text-xl font-semibold tabular-nums">{value}</p>
                </div>
              </div>
            ))}
          </div>
        ) : (
          <QuietState>No team members yet.</QuietState>
        )}
        <Button variant="link" className="mt-3 h-auto p-0 text-xs" onClick={onInvite}>
          Invite team member
        </Button>
      </SectionState>
    </DashboardSection>
  );
}
