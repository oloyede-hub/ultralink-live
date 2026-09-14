import { Suspense } from 'react';
import { AppLoading } from '@/components/common/loader';
import { LiveSessionRoom } from '@/components/request-live-expert/live-session-room';

export default async function LiveSessionPage({
  params,
}: {
  params: Promise<{ sessionId: string }>;
}) {
  const { sessionId } = await params;
  return (
    <Suspense fallback={<AppLoading message="Loading session..." />}>
      <LiveSessionRoom sessionId={sessionId} />
    </Suspense>
  );
}
