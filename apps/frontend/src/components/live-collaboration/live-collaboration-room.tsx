'use client';
import { useEffect, useState } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { AppLoading } from '@/components/common/loader';
import { EmptyState } from '@/components/shared/EmptyState/empty-state';
import { Button } from '@/components/ui/button';
import { useAuthStore } from '@/features/auth/store/auth.store';
import { useSocket } from '@/providers/SocketProvider';
import { useLiveUpdates } from '@/features/live-collaboration/hooks/use-live-updates';
import { collaborationError } from '@/features/live-collaboration/lib/collaboration.utils';
import { useLiveSession } from '@/features/live-collaboration/hooks/use-live-session';
import { useMediaDevices } from '@/features/live-collaboration/hooks/use-media-devices';
import { useLiveMedia } from '@/features/live-collaboration/hooks/use-live-media';
import { PreflightModal } from './room/preflight-modal';
import { DevicePreflight } from './device-preflight';
import { SessionHeader } from './session-header';
import { SessionControls } from './session-controls';
import { ClinicalWorkspace } from './clinical-workspace';
import { PhoneCameraPairing } from './phone-camera-pairing';
import type { DrawerTab } from './room/collaboration-drawer';
import { RemoteAudio } from './remote-audio';
export function LiveCollaborationRoom({ sessionId }: { sessionId: string }) {
  const currentWorkspace = useAuthStore((s) => s.currentWorkspace?.id),
    userId = useAuthStore((s) => s.user?.id);
  const workspaceId = useSearchParams().get('workspace') || currentWorkspace;
  if (!workspaceId || !userId)
    return (
      <EmptyState title="Session unavailable" description="Sign in and select your workspace." />
    );
  return (
    <ConnectedRoom
      key={workspaceId + sessionId}
      workspaceId={workspaceId}
      sessionId={sessionId}
      userId={userId}
    />
  );
}
function ConnectedRoom({
  workspaceId,
  sessionId,
  userId,
}: {
  workspaceId: string;
  sessionId: string;
  userId: string;
}) {
  const router = useRouter(),
    { socket, isConnected } = useSocket();
  const [joined, setJoined] = useState(false),
    [muted, setMuted] = useState(false);
  const [tab, setTab] = useState<DrawerTab | null>(null);
  const [setupOpen, setSetupOpen] = useState(false);
  const [phoneReady, setPhoneReady] = useState(false);
  const devices = useMediaDevices();
  const { room, join, leave, end } = useLiveSession(workspaceId, sessionId);
  useLiveUpdates(workspaceId);
  const media = useLiveMedia(
    socket,
    workspaceId,
    sessionId,
    joined && room.data?.status !== 'ENDED',
    devices.sources,
  );
  const stopDevices = devices.stop;
  useEffect(() => {
    if (room.data?.status === 'ENDED' || media.state === 'ENDED') stopDevices();
  }, [room.data?.status, media.state, stopDevices]);
  if (room.isPending) return <AppLoading message="Opening clinical workspace..." />;
  if (!room.data || room.isError)
    return (
      <EmptyState
        title="Session unavailable"
        description="You must be an authorized case and session participant."
        action={<Button onClick={() => void room.refetch()}>Try again</Button>}
      />
    );
  const session = room.data,
    participant = session.participants.find((p) => p.userId === userId);
  const operator = participant?.role === 'HOST' || participant?.role === 'OPERATOR';
  const ended = session.status === 'ENDED';
  function handleLeave() {
    const exitRoom = () => {
      setJoined(false);
      devices.stop();
      router.push('/dashboard/cases/' + session.caseId + '?workspace=' + workspaceId);
    };
    if (joined) leave.mutate(undefined, { onSuccess: exitRoom });
    else exitRoom();
  }
  const controls = !ended ? (
    <SessionControls
      sources={devices.sources}
      enabled={joined}
      canEnd={['HOST', 'EXPERT'].includes(participant?.role || '')}
      onEnd={() =>
        end.mutate(undefined, {
          onSuccess: () => {
            setJoined(false);
            devices.stop();
          },
        })
      }
      muted={muted}
      onMute={() => setMuted(!muted)}
      pending={end.isPending}
    />
  ) : null;
  const preflight = !ended ? (
    <DevicePreflight
      devices={devices}
      embedded
      settings={joined}
      phoneReady={phoneReady}
      phone={
        operator ? (
          <PhoneCameraPairing
            workspaceId={workspaceId}
            sessionId={sessionId}
            onReady={setPhoneReady}
          />
        ) : undefined
      }
      operator={operator}
      connected={isConnected}
      onJoin={() => {
        if (joined) setSetupOpen(false);
        else
          join.mutate(undefined, {
            onSuccess: () => {
              setJoined(true);
              setSetupOpen(false);
            },
          });
      }}
      pending={join.isPending}
    />
  ) : null;
  return (
    <section className="dark collaboration-surface flex h-dvh min-h-0 flex-col overflow-hidden bg-background text-foreground">
      <SessionHeader
        session={session}
        workspaceId={workspaceId}
        network={media.network}
        tab={tab}
        onTab={setTab}
        status={ended ? 'ENDED' : joined ? media.state : 'READY TO JOIN'}
        onLeave={handleLeave}
      />
      {(media.error || devices.error || join.error || end.error || leave.error) && (
        <p role="alert" className="rounded-lg bg-destructive/10 p-3 text-sm text-destructive">
          {media.error ||
            devices.error ||
            collaborationError(join.error || end.error || leave.error)}
          {media.state === 'FAILED' && (
            <Button size="sm" className="ml-3" onClick={() => setJoined(false)}>
              Retry preflight
            </Button>
          )}
        </p>
      )}
      {media.state === 'RECONNECTING' && (
        <p role="status" className="text-sm text-warning">
          Connection interrupted. Attempting to reconnect...
        </p>
      )}
      {ended && (
        <p className="rounded-lg bg-secondary p-4 text-sm text-foreground">
          This session has ended. Its case and conversation remain available.
        </p>
      )}
      <ClinicalWorkspace
        tab={tab}
        onTab={setTab}
        operator={operator}
        expert={participant?.role === 'EXPERT'}
        sources={devices.sources}
        remote={media.remote}
        onMore={ended ? undefined : () => setSetupOpen(true)}
        onLeave={handleLeave}
        controls={controls}
        session={session}
        userId={userId}
        network={media.network}
        socket={socket}
        joined={joined && !ended && media.state !== 'ENDED'}
        workspaceId={workspaceId}
        sessionId={sessionId}
      />
      <PreflightModal
        open={!ended && setupOpen}
        // Restore the next line to show preflight automatically before joining.
        // open={!ended && (!joined || setupOpen)}
        required={!joined}
        onClose={() => setSetupOpen(false)}
        onLeave={handleLeave}
      >
        {preflight}
        {join.error && (
          <p role="alert" className="text-sm text-destructive">
            {collaborationError(join.error)}
          </p>
        )}
      </PreflightModal>
      <div className="space-y-1">
        {media.remote
          .filter((item) => item.kind === 'audio')
          .map((item) => (
            <div key={item.peer.id} className="max-w-xs">
              <RemoteAudio stream={item.stream} name={item.peer.name} muted={muted} />
            </div>
          ))}
      </div>
    </section>
  );
}
