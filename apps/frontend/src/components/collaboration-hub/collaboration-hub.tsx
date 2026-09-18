'use client';
import Link from 'next/link';
import { useState } from 'react';
import { useSearchParams } from 'next/navigation';
import { CalendarDays, Video, Clock3, UsersRound, ArrowLeft } from 'lucide-react';
import { SectionHeader } from '@/components/shared/SectionHeader/section-header';
import { EmptyState } from '@/components/shared/EmptyState/empty-state';
import { Button } from '@/components/ui/button';
import { useCasePermissions } from '@/features/clinical-case/use-case-permissions';
import { useAuthStore } from '@/features/auth/store/auth.store';
import { useLiveUpdates } from '@/features/live-collaboration/hooks/use-live-updates';
import { useCollaborationUpdates } from '@/features/live-collaboration/hooks/use-collaboration-updates';
import { CollaborationCasePicker } from '@/components/clinical-cases/collaboration-case-picker';
import { HubHero } from './hub-hero';
import { HubSection } from './hub-section';
import { HubHistory } from './hub-history';
export function CollaborationHub() {
  const permissions = useCasePermissions();
  const role = useAuthStore((s) => s.currentMember?.role);
  if (!permissions.workspaceId)
    return (
      <EmptyState
        title="Select a workspace"
        description="Choose a workspace to view its clinical collaborations."
      />
    );
  return (
    <WorkspaceHub
      key={permissions.workspaceId}
      workspaceId={permissions.workspaceId}
      canRequest={permissions.canRequestLiveExpert}
      canSchedule={permissions.canSchedule}
      expert={role === 'EXPERT' && !permissions.canManage}
    />
  );
}
function WorkspaceHub({
  workspaceId,
  canRequest,
  canSchedule,
  expert,
}: {
  workspaceId: string;
  canRequest: boolean;
  canSchedule: boolean;
  expert: boolean;
}) {
  const [picker, setPicker] = useState<'schedule-collaboration' | 'request-live-expert' | null>(
    null,
  );
  const history = useSearchParams().get('view') === 'history';
  useLiveUpdates(workspaceId);
  useCollaborationUpdates(workspaceId);
  const schedule = (
    <Button
      variant="outline"
      size="sm"
      leftIcon={<CalendarDays className="size-4" />}
      onClick={() => setPicker('schedule-collaboration')}
    >
      Schedule Collaboration
    </Button>
  );
  return (
    <div className="mx-auto w-full max-w-screen-2xl space-y-5 pb-8">
      <SectionHeader
        title="Live Collaboration"
        description="Connect with experts in real time for ultrasound guidance and support."
        action={
          <div className="flex flex-wrap gap-2">
            {canSchedule && schedule}
            {canRequest && (
              <Button
                size="sm"
                leftIcon={<UsersRound className="size-4" />}
                onClick={() => setPicker('request-live-expert')}
              >
                Request Live Expert
              </Button>
            )}
            {expert && (
              <Button asChild variant="outline" size="sm">
                <Link href="/dashboard/cases">Assigned Cases</Link>
              </Button>
            )}
          </div>
        }
      />
      {history ? (
        <Button asChild variant="link">
          <Link href="/dashboard/live-collaboration">
            <ArrowLeft className="size-4" />
            Back to collaboration hub
          </Link>
        </Button>
      ) : (
        <>
          <HubHero />
          <div className="grid gap-4 lg:grid-cols-3">
            <HubSection
              workspaceId={workspaceId}
              section="active"
              title="Active Sessions"
              icon={<Video className="size-4" />}
            />
            <HubSection
              workspaceId={workspaceId}
              section="upcoming"
              title={expert ? 'Upcoming Consultations' : 'Upcoming Sessions'}
              icon={<CalendarDays className="size-4" />}
              emptyAction={canSchedule ? schedule : undefined}
            />
            <HubSection
              workspaceId={workspaceId}
              section="requests"
              title={expert ? 'Incoming Requests' : 'Pending Requests & Updates'}
              icon={<Clock3 className="size-4" />}
            />
          </div>
        </>
      )}
      <HubHistory key={String(history)} workspaceId={workspaceId} full={history} />
      {picker && (
        <CollaborationCasePicker
          workspaceId={workspaceId}
          action={picker}
          onClose={() => setPicker(null)}
        />
      )}
    </div>
  );
}
