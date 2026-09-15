'use client';
import { useEffect, useState } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { AppLoading } from '@/components/common/loader';
import { EmptyState } from '@/components/shared/EmptyState/empty-state';
import { Button } from '@/components/ui/button';
import { useAuthStore } from '@/features/auth/store/auth.store';
import { useSocket } from '@/providers/SocketProvider';
import { liveExpertApi } from '@/components/request-live-expert/request-live-expert.adapter';
import { useLiveUpdates } from '@/components/request-live-expert/use-live-updates';
import { collaborationError } from '@/components/schedule-collaboration/collaboration.api';
import { api } from '@/lib/axios';
import { useMediaDevices } from './use-media-devices';
import { useLiveMedia } from './use-live-media';
import { DeviceSettings } from './device-settings';
import { DevicePreflight } from './device-preflight';
import { SessionHeader } from './session-header';
import { SessionPanel } from './session-panel';
import { SessionControls } from './session-controls';
import { ClinicalWorkspace } from './clinical-workspace';
import { PhoneCameraPairing } from './phone-camera-pairing';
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
    client = useQueryClient(),
    { socket, isConnected } = useSocket();
  const [joined, setJoined] = useState(false),
    [muted, setMuted] = useState(false);
  const [phoneReady, setPhoneReady] = useState(false);
  const devices = useMediaDevices();
  const room = useQuery({
    queryKey: ['live-session', workspaceId, sessionId],
    queryFn: () => liveExpertApi.room(workspaceId, sessionId),
    refetchInterval: 15000,
  });
  useLiveUpdates(workspaceId);
  const media = useLiveMedia(
    socket,
    workspaceId,
    sessionId,
    joined && room.data?.status !== 'ENDED',
    devices.sources,
  );
  const join = useMutation({
    mutationFn: () => liveExpertApi.join(workspaceId, sessionId),
    onSuccess: (session) => {
      client.setQueryData(['live-session', workspaceId, sessionId], session);
      setJoined(true);
    },
  });
  const leave = useMutation({
    mutationFn: () =>
      api.post('/workspaces/' + workspaceId + '/live-sessions/' + sessionId + '/leave'),
    onSuccess: () => {
      setJoined(false);
      devices.stop();
      router.push('/dashboard/cases/' + room.data!.caseId + '?workspace=' + workspaceId);
    },
  });
  const end = useMutation({
    mutationFn: () => liveExpertApi.end(workspaceId, sessionId),
    onSuccess: (session) => {
      client.setQueryData(['live-session', workspaceId, sessionId], session);
      setJoined(false);
      devices.stop();
    },
  });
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
  const controls = joined ? (
    <SessionControls
      sources={devices.sources}
      deviceSettings={
        <DeviceSettings
          devices={devices}
          operator={operator}
          connected={isConnected}
          workspaceId={workspaceId}
          sessionId={sessionId}
        />
      }
      canEnd={['HOST', 'EXPERT'].includes(participant?.role || '')}
      onEnd={() => end.mutate()}
      muted={muted}
      onMute={() => setMuted(!muted)}
      pending={end.isPending}
    />
  ) : null;
  const preflight =
    !joined && !ended ? (
      <DevicePreflight
        devices={devices}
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
        onJoin={() => join.mutate()}
        pending={join.isPending}
      />
    ) : null;
  const panel = (
    <SessionPanel
      session={session}
      workspaceId={workspaceId}
      joined={joined && !ended}
      network={media.network}
    />
  );
  return (
    <section className="-m-2 space-y-3 rounded-xl bg-slate-950 p-3 sm:p-4">
      <SessionHeader
        session={session}
        workspaceId={workspaceId}
        status={ended ? 'ENDED' : joined ? media.state : 'READY TO JOIN'}
        onLeave={() => {
          if (joined) leave.mutate();
          else {
            devices.stop();
            router.push('/dashboard/cases/' + session.caseId + '?workspace=' + workspaceId);
          }
        }}
      />
      {(media.error || devices.error || join.error || end.error || leave.error) && (
        <p role="alert" className="rounded-lg bg-red-950 p-3 text-sm text-red-200">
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
        <p role="status" className="text-sm text-amber-300">
          Connection interrupted. Attempting to reconnect...
        </p>
      )}
      {ended && (
        <p className="rounded-lg bg-slate-800 p-4 text-sm text-slate-200">
          This session has ended. Its case and conversation remain available.
        </p>
      )}
      <ClinicalWorkspace
        operator={operator}
        expert={participant?.role === 'EXPERT'}
        sources={devices.sources}
        remote={media.remote}
        preflight={preflight}
        controls={controls}
        panel={panel}
        socket={socket}
        joined={joined && !ended && media.state !== 'ENDED'}
        workspaceId={workspaceId}
        sessionId={sessionId}
      />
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
