import { ArrowLeft, ArrowRight, Pencil, Send, ShieldCheck } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/shared/Card/card';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { StatusBadge } from '@/components/shared/StatusBadge/status-badge';
import type { ClinicalCaseRecord } from '@/features/clinical-case/cases.api';
import { assignmentRoles, type ExpertSelection } from './assignment.api';
import { ExpertIdentity } from './expert-identity';
import { AssignmentHelp, AssignmentSummary } from './assignment-summary';

export function ReviewAssignmentStep({
  selected,
  clinicalCase,
  pending,
  error,
  onBack,
  onSend,
}: {
  selected: ExpertSelection[];
  clinicalCase: ClinicalCaseRecord;
  pending: boolean;
  error?: string;
  onBack: () => void;
  onSend: () => void;
}) {
  return (
    <div className="space-y-5">
      <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,2fr)_minmax(16rem,1fr)]">
        <section className="min-w-0 space-y-4">
          <div>
            <h2 className="font-semibold">Review Assignment</h2>
            <p className="text-sm text-muted-foreground">
              Check the details before sending the assignment requests.
            </p>
          </div>
          <Card variant="outline">
            <div className="flex items-center justify-between border-b border-border p-3">
              <h3 className="text-sm font-semibold">Experts ({selected.length})</h3>
              <Button
                variant="link"
                size="sm"
                disabled={pending}
                onClick={onBack}
                leftIcon={<Pencil />}
              >
                Edit
              </Button>
            </div>
            <Table>
              <TableHeader className="bg-muted/60">
                <TableRow>
                  {['Expert', 'Role', 'Status', 'Message'].map((label) => (
                    <TableHead key={label} className="text-xs">
                      {label}
                    </TableHead>
                  ))}
                </TableRow>
              </TableHeader>
              <TableBody>
                {selected.map((entry) => (
                  <TableRow key={entry.expert.id}>
                    <TableCell className="min-w-56">
                      <ExpertIdentity expert={entry.expert} />
                    </TableCell>
                    <TableCell>
                      <StatusBadge variant="primary" dot={false} size="sm">
                        {assignmentRoles[entry.role]}
                      </StatusBadge>
                    </TableCell>
                    <TableCell>
                      <StatusBadge variant="warning" size="sm">
                        Pending
                      </StatusBadge>
                    </TableCell>
                    <TableCell className="min-w-40 max-w-64 whitespace-pre-wrap break-words text-xs text-muted-foreground">
                      {entry.message.trim() || 'No personal message'}
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </Card>
          <AssignmentHelp />
        </section>
        <aside className="space-y-4">
          <AssignmentSummary clinicalCase={clinicalCase} />
          <Card variant="outline" className="flex gap-3 border-success/20 bg-success/5 p-4">
            <ShieldCheck className="size-5 shrink-0 text-success" />
            <div>
              <h3 className="text-sm font-semibold">Ready to send?</h3>
              <p className="mt-1 text-xs text-muted-foreground">
                You’re about to send assignment requests to {selected.length} expert
                {selected.length === 1 ? '' : 's'}.
              </p>
            </div>
          </Card>
        </aside>
      </div>
      {error && (
        <p role="alert" className="text-sm text-destructive">
          {error}
        </p>
      )}
      <div className="flex justify-between gap-3">
        <Button variant="outline" disabled={pending} onClick={onBack} leftIcon={<ArrowLeft />}>
          Back
        </Button>
        <Button
          disabled={pending || !selected.length}
          onClick={onSend}
          leftIcon={<Send />}
          rightIcon={<ArrowRight />}
        >
          {pending ? 'Sending...' : 'Send Assignment'}
        </Button>
      </div>
    </div>
  );
}
