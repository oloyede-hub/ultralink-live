import Link from 'next/link';
import { ArrowRight } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Textarea } from '@/components/ui/textarea';
import { CaseSummary } from './request-cards';
import type { RequestType } from '@/features/live-collaboration/types/live-expert.types';
import { useLiveRequestFlow } from '@/features/live-collaboration/hooks/use-live-request-flow';
import type { ClinicalCaseRecord } from '@/features/clinical-case/cases.api';
export function LiveRequestFormStep({
  flow,
  clinicalCase,
  caseId,
}: {
  flow: ReturnType<typeof useLiveRequestFlow>;
  clinicalCase: ClinicalCaseRecord;
  caseId: string;
}) {
  const {
    step,
    setStep,
    expertise,
    setExpertise,
    requestType,
    setRequestType,
    message,
    setMessage,
  } = flow;
  const expertiseOptions = [
    'Abdominal Imaging',
    'General Ultrasound',
    'Obstetric Imaging',
    'Emergency Radiology',
  ];
  const helpOptions = [
    { value: 'guidance', label: 'Expert guidance (during procedure)' },
    { value: 'second-opinion', label: 'Second opinion (review findings)' },
    { value: 'reporting', label: 'Reporting assistance' },
  ] as const;

  return (
    <>
      {step === 'form' && (
        <form
          className="space-y-6"
          onSubmit={(event) => {
            event.preventDefault();
            if (expertise) setStep('experts');
          }}
        >
          <CaseSummary clinicalCase={clinicalCase} />
          <div className="space-y-2">
            <Label htmlFor="live-expertise">
              Expertise needed{' '}
              <span className="text-destructive" aria-hidden="true">
                *
              </span>
            </Label>
            <Select value={expertise} onValueChange={setExpertise} required>
              <SelectTrigger id="live-expertise" aria-required="true">
                <SelectValue placeholder="Select expertise" />
              </SelectTrigger>
              <SelectContent>
                {expertiseOptions.map((option) => (
                  <SelectItem key={option} value={option}>
                    {option}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div className="space-y-2">
            <Label htmlFor="live-help">
              Type of help{' '}
              <span className="text-destructive" aria-hidden="true">
                *
              </span>
            </Label>
            <Select
              value={requestType}
              onValueChange={(value) => setRequestType(value as RequestType)}
              required
            >
              <SelectTrigger id="live-help">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {helpOptions.map((option) => (
                  <SelectItem key={option.value} value={option.value}>
                    {option.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div className="space-y-2">
            <Label htmlFor="live-message">
              Brief message <span className="font-normal text-muted-foreground">(optional)</span>
            </Label>
            <Textarea
              id="live-message"
              value={message}
              maxLength={500}
              onChange={(event) => setMessage(event.target.value)}
              placeholder="Add context to help the expert prepare..."
              aria-describedby="live-message-count"
            />
            <p
              id="live-message-count"
              className="text-right text-xs tabular-nums text-muted-foreground"
            >
              {message.length}/500
            </p>
          </div>
          <div className="flex flex-wrap justify-between gap-3 pt-6">
            <Button asChild variant="outline">
              <Link href={`/dashboard/cases/${caseId}`}>Cancel</Link>
            </Button>
            <Button type="submit" disabled={!expertise} rightIcon={<ArrowRight />}>
              Find Available Experts
            </Button>
          </div>
        </form>
      )}
    </>
  );
}
