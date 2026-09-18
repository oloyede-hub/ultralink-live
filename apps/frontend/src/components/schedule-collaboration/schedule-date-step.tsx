import { useSchedulingFlow } from '@/features/live-collaboration/hooks/use-scheduling-flow';
import { ArrowLeft, ArrowRight } from 'lucide-react';
import { AppLoading } from '@/components/common/loader';
import { DateCalendar } from '@/components/shared/DateCalendar/date-calendar';
import { Button } from '@/components/ui/button';
import { SchedulingExpertCard } from './scheduling-expert-card';
import { watTime } from '@/features/live-collaboration/lib/collaboration.utils';
import type { ClinicalCaseRecord } from '@/features/clinical-case/cases.api';
export function ScheduleDateStep({
  flow,
}: {
  flow: ReturnType<typeof useSchedulingFlow>;
  clinicalCase: ClinicalCaseRecord;
  caseId: string;
}) {
  const {
    step,
    setStep,
    day,
    setDay,
    startsAt,
    setStartsAt,
    limits,
    resetSubmission,
    selectedMode,
    selectedExpert,
    slots,
  } = flow;

  return (
    <>
      {step === 'date' && selectedExpert && (
        <div className="space-y-6">
          <SchedulingExpertCard expert={selectedExpert} />
          <div className="px-2">
            <DateCalendar
              value={day}
              min={limits.min}
              max={limits.max}
              onChange={(value) => {
                setDay(value);
                setStartsAt('');
                resetSubmission();
              }}
            />
          </div>
          <fieldset className="space-y-3">
            <legend className="text-sm font-semibold">Available times (WAT)</legend>
            {slots.isPending ? (
              <AppLoading message="Checking times..." />
            ) : slots.isError ? (
              <p role="alert" className="text-sm text-destructive">
                Unable to load times.{' '}
                <Button variant="link" onClick={() => void slots.refetch()}>
                  Try again
                </Button>
              </p>
            ) : (
              <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
                {slots.data?.map((slot) => (
                  <Button
                    key={slot.startsAt}
                    type="button"
                    variant={startsAt === slot.startsAt ? 'primary' : 'outline'}
                    disabled={!slot.available}
                    aria-pressed={startsAt === slot.startsAt}
                    onClick={() => {
                      setStartsAt(slot.startsAt);
                      resetSubmission();
                    }}
                  >
                    {watTime(slot.startsAt)}
                  </Button>
                ))}
              </div>
            )}
            {slots.data && !slots.data.some((slot) => slot.available) && (
              <p className="text-sm text-muted-foreground">
                No times available on this date. Choose another day.
              </p>
            )}
          </fieldset>
          <p className="text-xs text-muted-foreground">
            Timezone: West Africa Time (WAT) · 30-minute sessions
          </p>
          <div className="flex justify-between gap-3 pt-3">
            <Button
              variant="outline"
              leftIcon={<ArrowLeft />}
              onClick={() => setStep(selectedMode === 'assigned' ? 'choose' : 'experts')}
            >
              Back
            </Button>
            <Button
              rightIcon={<ArrowRight />}
              disabled={
                !startsAt ||
                !slots.data?.some((slot) => slot.startsAt === startsAt && slot.available)
              }
              onClick={() => setStep('review')}
            >
              Continue
            </Button>
          </div>
        </div>
      )}
    </>
  );
}
