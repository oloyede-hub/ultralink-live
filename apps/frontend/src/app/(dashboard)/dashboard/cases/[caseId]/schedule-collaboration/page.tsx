import { Suspense } from 'react';
import { AppLoading } from '@/components/common/loader';
import { ScheduleCollaborationFlow } from '@/components/schedule-collaboration/schedule-collaboration-flow';
export default async function ScheduleCollaborationPage({
  params,
}: {
  params: Promise<{ caseId: string }>;
}) {
  const { caseId } = await params;
  return (
    <Suspense fallback={<AppLoading message="Loading collaboration..." />}>
      <ScheduleCollaborationFlow key={caseId} caseId={caseId} />
    </Suspense>
  );
}
