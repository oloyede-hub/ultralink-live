import { requestError as errorMessage } from '@/features/live-collaboration/lib/collaboration.utils';
import { Info, Send } from 'lucide-react';
import { Card } from '@/components/shared/Card/card';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { ExpertCard } from './request-cards';
import { useLiveRequestFlow } from '@/features/live-collaboration/hooks/use-live-request-flow';
import type { ClinicalCaseRecord } from '@/features/clinical-case/cases.api';
export function LiveRequestConfirmationStep({
  flow,
}: {
  flow: ReturnType<typeof useLiveRequestFlow>;
  clinicalCase: ClinicalCaseRecord;
  caseId: string;
}) {
  const { step, setStep, message, setMessage, selectedExpert, create } = flow;

  return (
    <>
      {step === 'confirmation' && selectedExpert && (
        <div className="flex min-h-120 flex-col gap-6">
          <ExpertCard expert={selectedExpert} />
          <div className="space-y-2">
            <Label htmlFor="expert-message">
              Message to expert{' '}
              <span className="font-normal text-muted-foreground">(optional)</span>
            </Label>
            <Textarea
              id="expert-message"
              value={message}
              maxLength={500}
              disabled={create.isPending}
              onChange={(event) => setMessage(event.target.value)}
              aria-describedby="expert-message-count"
            />
            <p
              id="expert-message-count"
              className="text-right text-xs tabular-nums text-muted-foreground"
            >
              {message.length}/500
            </p>
          </div>
          <Card variant="medical" className="flex items-start gap-3 p-4">
            <Info className="mt-0.5 size-4 shrink-0 text-primary" />
            <p className="text-sm leading-relaxed">
              <span className="font-semibold text-primary">
                This will be sent as a real-time request.
              </span>
              <br />
              The expert will be notified immediately and can accept or decline.
            </p>
          </Card>
          {create.error && (
            <p role="alert" className="text-sm text-destructive">
              {errorMessage(create.error)}
            </p>
          )}
          <div className="mt-auto flex justify-between gap-3 pt-6">
            <Button
              variant="outline"
              disabled={create.isPending}
              onClick={() => setStep('experts')}
            >
              Back
            </Button>
            <Button
              disabled={create.isPending}
              onClick={() => create.mutate()}
              rightIcon={<Send />}
            >
              {create.isPending ? 'Sending...' : 'Send Request'}
            </Button>
          </div>
        </div>
      )}
    </>
  );
}
