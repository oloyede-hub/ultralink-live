import { ArrowLeft } from 'lucide-react';
import { AppLoading } from '@/components/common/loader';
import { EmptyState } from '@/components/shared/EmptyState/empty-state';
import { StatusDot } from '@/components/shared/StatusDot/status-dot';
import { Button } from '@/components/ui/button';
import { ExpertCard } from './request-cards';
import { useLiveRequestFlow } from '@/features/live-collaboration/hooks/use-live-request-flow';
import type { ClinicalCaseRecord } from '@/features/clinical-case/cases.api';
export function LiveRequestExpertsStep({
  flow,
}: {
  flow: ReturnType<typeof useLiveRequestFlow>;
  clinicalCase: ClinicalCaseRecord;
  caseId: string;
}) {
  const { step, setStep, expertise, selectExpert, filter, setFilter, expertsQuery } = flow;
  const experts = [...(expertsQuery.data || [])]
    .sort(
      (a, b) => Number(b.id === flow.preferredExpertId) - Number(a.id === flow.preferredExpertId),
    )
    .filter(
      (expert) =>
        filter === 'All' ||
        (filter === 'Radiologists'
          ? /radiolog/i.test(expert.profession + ' ' + expert.title)
          : filter === 'Sonographers'
            ? /sonograph|ultrasound/i.test(expert.profession + ' ' + expert.title)
            : expert.specialty.toLowerCase() === expertise.toLowerCase()),
    );
  return (
    <>
      {step === 'experts' && (
        <div className="space-y-4">
          <div className="flex flex-wrap gap-2" aria-label="Filter experts">
            {['All', 'Radiologists', 'Sonographers', expertise].filter(Boolean).map((option) => (
              <Button
                key={option}
                type="button"
                variant={filter === option ? 'primary' : 'secondary'}
                size="xs"
                aria-pressed={filter === option}
                onClick={() => setFilter(option)}
              >
                {option}
              </Button>
            ))}
          </div>
          {expertsQuery.isPending ? (
            <AppLoading message="Finding available experts..." />
          ) : expertsQuery.isError ? (
            <EmptyState
              title="Unable to load experts"
              description="Please try again."
              action={<Button onClick={() => void expertsQuery.refetch()}>Try again</Button>}
            />
          ) : (
            <>
              <p role="status" className="flex items-center gap-2 text-sm font-medium text-success">
                <StatusDot variant="success" />
                {experts.length} {experts.length === 1 ? 'expert' : 'experts'} available now
              </p>
              {flow.preferredExpertId && (
                <p className="text-sm text-muted-foreground">
                  {experts.some((expert) => expert.id === flow.preferredExpertId)
                    ? 'Your preferred expert is listed first. Confirm your choice below.'
                    : 'Your preferred expert is not currently available in this list. You can choose another expert.'}
                </p>
              )}
              {experts.length ? (
                <div className="space-y-3">
                  {experts.map((expert) => (
                    <ExpertCard
                      key={expert.id}
                      expert={expert}
                      onRequest={() => {
                        selectExpert(expert);
                      }}
                    />
                  ))}
                </div>
              ) : (
                <EmptyState
                  title="No experts available"
                  description="No workspace experts match this filter right now. Try another filter or check again shortly."
                />
              )}
            </>
          )}
          <Button variant="outline" leftIcon={<ArrowLeft />} onClick={() => setStep('form')}>
            Back
          </Button>
        </div>
      )}
    </>
  );
}
