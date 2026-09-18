import { useSchedulingFlow } from '@/features/live-collaboration/hooks/use-scheduling-flow';
import { ArrowLeft } from 'lucide-react';
import { EmptyState } from '@/components/shared/EmptyState/empty-state';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { SchedulingExpertCard, expertDescription } from './scheduling-expert-card';
import type { ClinicalCaseRecord } from '@/features/clinical-case/cases.api';
export function ScheduleExpertsStep({
  flow,
}: {
  flow: ReturnType<typeof useSchedulingFlow>;
  clinicalCase: ClinicalCaseRecord;
  caseId: string;
}) {
  const { step, setStep, setExpertId, search, setSearch, setStartsAt, resetSubmission, experts } =
    flow;
  const filtered = (experts.data || []).filter(
    (expert) =>
      expert.online &&
      `${expert.name} ${expertDescription(expert)} ${expert.specialty}`
        .toLowerCase()
        .includes(search.trim().toLowerCase()),
  );

  return (
    <>
      {step === 'experts' && (
        <div className="space-y-4">
          <Label htmlFor="expert-search" className="sr-only">
            Search experts
          </Label>
          <Input
            id="expert-search"
            placeholder="Search by name or specialty"
            value={search}
            onChange={(event) => setSearch(event.target.value)}
          />
          <p role="status" className="text-sm text-muted-foreground">
            {filtered.length} online {filtered.length === 1 ? 'expert' : 'experts'} found
          </p>
          {filtered.map((expert) => (
            <SchedulingExpertCard
              key={expert.id}
              expert={expert}
              onSelect={() => {
                setExpertId(expert.id);
                setStartsAt('');
                resetSubmission();
                setStep('date');
              }}
            />
          ))}
          {!filtered.length && (
            <EmptyState
              title={search.trim() ? 'No matching online experts' : 'No experts online right now'}
              description="Try another search or check again shortly."
              action={
                <Button
                  variant="outline"
                  disabled={experts.isFetching}
                  onClick={() => void experts.refetch()}
                >
                  Refresh experts
                </Button>
              }
            />
          )}
          <Button variant="outline" leftIcon={<ArrowLeft />} onClick={() => setStep('choose')}>
            Back
          </Button>
        </div>
      )}
    </>
  );
}
