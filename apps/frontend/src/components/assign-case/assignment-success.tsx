import Link from 'next/link';
import {
  ArrowRight,
  CalendarDays,
  Check,
  FolderOpen,
  MessageSquare,
  PlusCircle,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/shared/Card/card';
import { IconContainer } from '@/components/shared/IconContainer/icon-container';
import { StatusBadge } from '@/components/shared/StatusBadge/status-badge';
import { ExpertIdentity, ExpertProfileButton } from './expert-identity';
import { assignmentUrl, type AssignmentRecord } from './assignment.api';

export function AssignmentSuccess({
  records,
  workspaceId,
  caseId,
  onRestart,
}: {
  records: AssignmentRecord[];
  workspaceId: string;
  caseId: string;
  onRestart: () => void;
}) {
  const caseUrl = `/dashboard/cases/${caseId}?workspace=${workspaceId}`;
  const actions = [
    {
      label: 'Send Message',
      description: 'Add more information to the case',
      href: `${caseUrl}#discussion`,
      icon: MessageSquare,
    },
    {
      label: 'Schedule Collaboration',
      description: 'Plan a live session with an expert',
      href: `/dashboard/cases/${caseId}/schedule-collaboration?workspace=${workspaceId}`,
      icon: CalendarDays,
    },
    { label: 'View Case', description: 'Go to case details', href: caseUrl, icon: FolderOpen },
    {
      label: 'Assign More Experts',
      description: 'Invite additional experts',
      href: assignmentUrl(caseId, workspaceId),
      icon: PlusCircle,
    },
  ];
  return (
    <div className="mx-auto max-w-5xl space-y-8 py-6">
      <header className="flex flex-col items-center gap-3 text-center">
        <IconContainer
          variant="success"
          size="xl"
          className="mb-2 size-24 rounded-full [&>svg]:size-12"
        >
          <Check />
        </IconContainer>
        <h1 className="text-2xl font-semibold">Assignment Request Sent!</h1>
        <p className="text-sm text-muted-foreground">
          Your expert invitations have been sent successfully.
        </p>
      </header>
      <Card variant="outline" className="mx-auto max-w-4xl divide-y divide-border px-4">
        {records.map((record) => (
          <div key={record.id} className="flex flex-wrap items-center justify-between gap-3 py-4">
            <ExpertIdentity expert={record.expert} />
            <StatusBadge
              variant={
                record.status === 'ACCEPTED'
                  ? 'success'
                  : record.status === 'DECLINED'
                    ? 'danger'
                    : 'warning'
              }
              size="sm"
            >
              {record.status === 'PENDING' ? 'Pending response' : record.status.toLowerCase()}
            </StatusBadge>
            <ExpertProfileButton expert={record.expert} />
          </div>
        ))}
      </Card>
      <section className="space-y-4">
        <h2 className="text-center font-semibold">What would you like to do next?</h2>
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {actions.map(({ label, description, href, icon: Icon }) => (
            <Button
              key={label}
              asChild
              variant="outline"
              className="h-auto whitespace-normal p-5 text-center"
            >
              <Link href={href} onClick={label === 'Assign More Experts' ? onRestart : undefined}>
                <span className="flex flex-col items-center gap-2">
                  <Icon className="size-6 text-primary" />
                  <span className="font-semibold">{label}</span>
                  <span className="text-xs font-normal text-muted-foreground">{description}</span>
                </span>
              </Link>
            </Button>
          ))}
        </div>
      </section>
      <div className="text-center">
        <Button asChild variant="link">
          <Link href={caseUrl}>
            Back to Case <ArrowRight />
          </Link>
        </Button>
      </div>
    </div>
  );
}
