import { CalendarDays, Clock3, UserRound } from 'lucide-react';
import { Card } from '@/components/shared/Card/card';
import { CaseSummary } from '@/components/request-live-expert/request-cards';
import type { ClinicalCaseRecord } from '@/features/clinical-case/cases.api';
import type { ExpertProfile } from '@/features/live-collaboration/types/live-expert.types';
import { expertDescription } from './scheduling-expert-card';
import { watDate, watTime } from '@/features/live-collaboration/lib/collaboration.utils';
export function CollaborationSummary({
  startsAt,
  expert,
  clinicalCase,
}: {
  startsAt: string;
  expert: ExpertProfile;
  clinicalCase: ClinicalCaseRecord;
}) {
  return (
    <Card variant="outline" className="space-y-5 p-4 sm:p-5">
      <div className="flex gap-4">
        <CalendarDays className="mt-1 size-7 shrink-0 text-primary" />
        <div>
          <p className="text-sm text-muted-foreground">Date &amp; time</p>
          <p className="text-sm font-medium">
            {watDate(startsAt)}
            <br />
            {watTime(startsAt)} (WAT)
          </p>
        </div>
      </div>
      <div className="flex gap-4">
        <UserRound className="mt-1 size-7 shrink-0 text-primary" />
        <div>
          <p className="text-sm text-muted-foreground">Expert</p>
          <p className="text-sm font-medium">{expert.name}</p>
          <p className="text-xs capitalize text-muted-foreground">{expertDescription(expert)}</p>
        </div>
      </div>
      <div className="flex gap-4">
        <Clock3 className="mt-1 size-7 shrink-0 text-primary" />
        <div>
          <p className="text-sm text-muted-foreground">Estimated duration</p>
          <p className="text-sm font-medium">30 minutes</p>
        </div>
      </div>
      <CaseSummary clinicalCase={clinicalCase} />
    </Card>
  );
}
