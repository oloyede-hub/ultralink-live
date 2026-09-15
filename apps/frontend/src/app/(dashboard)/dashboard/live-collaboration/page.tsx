import { Suspense } from 'react';
import { AppLoading } from '@/components/common/loader';
import { CollaborationHub } from '@/components/collaboration-hub/collaboration-hub';
export default function LiveCollaborationPage() {
  return (
    <Suspense fallback={<AppLoading message="Loading collaborations..." />}>
      <CollaborationHub />
    </Suspense>
  );
}
