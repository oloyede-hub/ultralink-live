'use client';
import { AppLoading } from '@/components/common/loader';
import { SectionHeader } from '@/components/shared/SectionHeader/section-header';
import { EmptyState } from '@/components/shared/EmptyState/empty-state';
import { useLiveRequestFlow } from '@/features/live-collaboration/hooks/use-live-request-flow';
import { LiveRequestFormStep } from './live-request-form-step';
import { LiveRequestExpertsStep } from './live-request-experts-step';
import { LiveRequestConfirmationStep } from './live-request-confirmation-step';
import { LiveRequestStatus } from './live-request-status';
export function RequestLiveExpertFlow({ caseId }: { caseId: string }) {
  const flow = useLiveRequestFlow(caseId);
  const { clinicalCaseQuery, requestId, step } = flow;
  if (clinicalCaseQuery.isPending) return <AppLoading message="Loading clinical case..." />;
  if (!clinicalCaseQuery.data)
    return (
      <EmptyState
        title="Case unavailable"
        description="This case could not be loaded in your current workspace."
      />
    );
  const clinicalCase = clinicalCaseQuery.data;

  if (requestId)
    return <LiveRequestStatus flow={flow} clinicalCase={clinicalCase} caseId={caseId} />;

  return (
    <section className="mx-auto flex w-full max-w-lg flex-col gap-6 py-4 sm:py-8">
      <SectionHeader
        title={
          step === 'form'
            ? 'Request Live Expert'
            : step === 'experts'
              ? 'Available Experts'
              : 'Confirm Request'
        }
        description={
          step === 'form'
            ? 'Tell us what kind of help you need for this case.'
            : step === 'experts'
              ? 'Experts currently online and available now.'
              : 'Send a live collaboration request to this expert.'
        }
      />
      <LiveRequestFormStep flow={flow} clinicalCase={clinicalCase} caseId={caseId} />
      <LiveRequestExpertsStep flow={flow} clinicalCase={clinicalCase} caseId={caseId} />
      <LiveRequestConfirmationStep flow={flow} clinicalCase={clinicalCase} caseId={caseId} />
    </section>
  );
}
