'use client';
import { useSchedulingFlow } from '@/features/live-collaboration/hooks/use-scheduling-flow';
import { AppLoading } from '@/components/common/loader';
import { SectionHeader } from '@/components/shared/SectionHeader/section-header';
import { EmptyState } from '@/components/shared/EmptyState/empty-state';
import { Button } from '@/components/ui/button';
import { CollaborationStatus } from './collaboration-status';
import { ScheduleChooseStep } from './schedule-choose-step';
import { ScheduleExpertsStep } from './schedule-experts-step';
import { ScheduleDateStep } from './schedule-date-step';
import { ScheduleReviewStep } from './schedule-review-step';
export function ScheduleCollaborationFlow({ caseId }: { caseId: string }) {
  const flow = useSchedulingFlow(caseId);
  const { caseQuery, requestId, step, request, experts } = flow;
  if (caseQuery.isPending) return <AppLoading message="Loading clinical case..." />;
  if (!caseQuery.data)
    return (
      <EmptyState
        title="Case unavailable"
        description="This case could not be loaded."
        action={<Button onClick={() => void caseQuery.refetch()}>Try again</Button>}
      />
    );
  const clinicalCase = caseQuery.data;
  if (requestId)
    return (
      <section className="mx-auto w-full max-w-lg py-4 sm:py-8">
        {request.isPending ? (
          <AppLoading message="Loading collaboration..." />
        ) : request.data?.caseId === caseId ? (
          <CollaborationStatus
            key={request.data.id}
            request={request.data}
            clinicalCase={clinicalCase}
          />
        ) : (
          <EmptyState
            title="Request unavailable"
            description="This collaboration could not be loaded."
            action={<Button onClick={() => void request.refetch()}>Try again</Button>}
          />
        )}
      </section>
    );
  const titles = {
    choose: ['Schedule Collaboration', "Choose who you'd like to collaborate with."],
    experts: ['Find another expert', 'Choose an online expert from across the platform.'],
    date: ['Select Date & Time', 'Choose a date and time for the collaboration.'],
    review: ['Review Collaboration', 'Check the details before sending the request.'],
  };
  return (
    <section className="mx-auto flex w-full max-w-lg flex-col gap-6 py-4 sm:py-8">
      <SectionHeader title={titles[step][0]} description={titles[step][1]} />
      {experts.isPending ? (
        <AppLoading message="Loading experts..." />
      ) : experts.isError ? (
        <EmptyState
          title="Unable to load experts"
          description="Please try again."
          action={<Button onClick={() => void experts.refetch()}>Try again</Button>}
        />
      ) : (
        <>
          <ScheduleChooseStep flow={flow} clinicalCase={clinicalCase} caseId={caseId} />
          <ScheduleExpertsStep flow={flow} clinicalCase={clinicalCase} caseId={caseId} />
          <ScheduleDateStep flow={flow} clinicalCase={clinicalCase} caseId={caseId} />
          <ScheduleReviewStep flow={flow} clinicalCase={clinicalCase} caseId={caseId} />
        </>
      )}
    </section>
  );
}
