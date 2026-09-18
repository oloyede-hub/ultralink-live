import { useSchedulingFlow } from '@/features/live-collaboration/hooks/use-scheduling-flow';
import { ArrowRight } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { CollaborationSummary } from './collaboration-summary';
import { collaborationError } from '@/features/live-collaboration/lib/collaboration.utils';
import type { ClinicalCaseRecord } from '@/features/clinical-case/cases.api';
export function ScheduleReviewStep({
  flow,
  clinicalCase,
}: {
  flow: ReturnType<typeof useSchedulingFlow>;
  clinicalCase: ClinicalCaseRecord;
  caseId: string;
}) {
  const { step, setStep, startsAt, message, setMessage, selectedExpert, create } = flow;

  return (
    <>
      {step === 'review' && selectedExpert && (
        <div className="space-y-6">
          <CollaborationSummary
            startsAt={startsAt}
            expert={selectedExpert}
            clinicalCase={clinicalCase}
          />
          <div className="space-y-2">
            <Label htmlFor="schedule-message">
              Message to expert{' '}
              <span className="font-normal text-muted-foreground">(optional)</span>
            </Label>
            <Textarea
              id="schedule-message"
              value={message}
              disabled={create.isPending}
              maxLength={500}
              placeholder="Add any details to help the expert prepare..."
              onChange={(event) => setMessage(event.target.value)}
              aria-describedby="schedule-message-count"
            />
            <p
              id="schedule-message-count"
              className="text-right text-xs tabular-nums text-muted-foreground"
            >
              {message.length}/500
            </p>
          </div>
          {create.error && (
            <p role="alert" className="text-sm text-destructive">
              {collaborationError(create.error)}
            </p>
          )}
          <div className="flex justify-between gap-3 pt-3">
            <Button variant="outline" disabled={create.isPending} onClick={() => setStep('date')}>
              Back
            </Button>
            <Button
              rightIcon={<ArrowRight />}
              disabled={create.isPending}
              onClick={() => create.mutate()}
            >
              {create.isPending ? 'Sending...' : 'Request Session'}
            </Button>
          </div>
        </div>
      )}
    </>
  );
}
