import { Info } from 'lucide-react';
import { Card } from '@/components/shared/Card/card';
import { CaseSummary } from '@/components/request-live-expert/request-cards';
import type { ClinicalCaseRecord } from '@/features/clinical-case/cases.api';

export function AssignmentSummary({ clinicalCase }: { clinicalCase: ClinicalCaseRecord }) {
  return (
    <Card variant="outline" className="space-y-4 p-4">
      <h3 className="text-sm font-semibold">Case Summary</h3>
      <CaseSummary clinicalCase={clinicalCase} />
      <dl className="grid grid-cols-2 gap-3 text-xs">
        <dt className="text-muted-foreground">Case ID</dt>
        <dd className="break-all">{clinicalCase.reference}</dd>
        <dt className="text-muted-foreground">Patient reference</dt>
        <dd>{clinicalCase.patientReference || 'Not provided'}</dd>
        <dt className="text-muted-foreground">Created by</dt>
        <dd>{clinicalCase.createdByName || 'Not provided'}</dd>
        <dt className="text-muted-foreground">Created at</dt>
        <dd>
          {new Date(clinicalCase.createdAt).toLocaleString('en-GB', {
            dateStyle: 'medium',
            timeStyle: 'short',
            timeZone: 'Africa/Lagos',
          })}{' '}
          WAT
        </dd>
      </dl>
    </Card>
  );
}
export function AssignmentHelp() {
  return (
    <Card variant="medical" className="space-y-3 p-4 text-sm">
      <h3 className="flex items-center gap-2 font-semibold">
        <Info className="size-4 text-primary" />
        What happens next?
      </h3>
      <ul className="space-y-2 text-xs leading-relaxed text-muted-foreground">
        <li>You can assign one or more experts.</li>
        <li>They will receive a notification and can accept or decline.</li>
        <li>You will be notified of their response.</li>
        <li>
          Workspace experts can view the case and attachments, and participate in discussions.
        </li>
        <li>You can schedule a collaboration with them later.</li>
      </ul>
    </Card>
  );
}
