import type { ReactNode } from 'react';
import type { LiveSessionRoom } from '@/features/live-collaboration/types/live-expert.types';
import type { NetworkStats } from '@/features/live-collaboration/types/media.types';
import { CollaborationChat } from './collaboration-chat';
import { SessionParticipants } from './session-participants';
import { SavedCaptures } from './saved-captures';
import { CaseContext } from './room/case-context';
import type { DrawerTab } from './room/collaboration-drawer';

export function SessionPanel({
  session,
  workspaceId,
  joined,
  userId,
  measurements,
  capture,
  tab = 'case',
}: {
  session: LiveSessionRoom;
  workspaceId: string;
  joined: boolean;
  network: NetworkStats;
  userId: string;
  expert: boolean;
  measurements?: ReactNode;
  capture?: ReactNode;
  tab?: DrawerTab | null;
}) {
  // Keep editors mounted when panels close so unsaved notes and chat survive.
  return (
    <div className="min-w-0 text-foreground">
      <div hidden={tab !== 'case'}>
        <CaseContext session={session} workspaceId={workspaceId} />
      </div>
      <div hidden={tab !== 'chat'}>
        <CollaborationChat workspaceId={workspaceId} sessionId={session.id} joined={joined} />
      </div>
      <div hidden={tab !== 'participants'}>
        <SessionParticipants session={session} userId={userId} />
      </div>
      <div hidden={tab !== 'captures'} className="space-y-5">
        <h2 className="text-sm font-semibold">Captures & measurements</h2>
        {capture}
        {measurements}
        <h3 className="text-sm font-semibold">Saved frames</h3>
        <SavedCaptures workspaceId={workspaceId} sessionId={session.id} />
      </div>
    </div>
  );
}
