import { Suspense } from 'react';
import { AppLoading } from '@/components/common/loader';
import { LiveRequestInbox } from '@/components/request-live-expert/live-request-inbox';

export default function LiveRequestsPage() {
  return (
    <Suspense fallback={<AppLoading message="Loading requests..." />}>
      <LiveRequestInbox />
    </Suspense>
  );
}
