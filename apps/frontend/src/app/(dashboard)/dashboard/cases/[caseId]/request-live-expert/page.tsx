import { Suspense } from 'react';
import { AppLoading } from '@/components/common/loader';
import { RequestLiveExpertFlow } from '@/components/request-live-expert';

export default async function RequestLiveExpertPage({
  params,
}: {
  params: Promise<{ caseId: string }>;
}) {
  const { caseId } = await params;
  return (
    <Suspense fallback={<AppLoading message="Loading live request..." />}>
      <RequestLiveExpertFlow caseId={caseId} />
    </Suspense>
  );
}
