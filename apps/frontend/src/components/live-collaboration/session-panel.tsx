import type { ReactNode } from 'react';
import { Sparkles } from 'lucide-react';
import { Card } from '@/components/shared/Card/card';
import type { LiveSessionRoom } from '@/features/live-collaboration/types/live-expert.types';
import type { NetworkStats } from '@/features/live-collaboration/types/media.types';
import { CollaborationChat } from './collaboration-chat';
import { SessionTabs } from './session-tabs';
import { SessionParticipants } from './session-participants';
import { SessionInfo } from './session-info';
import { SavedCaptures } from './saved-captures';
export function SessionPanel({
  session,
  workspaceId,
  joined,
  network,
  userId,
  expert,
  measurements,
  capture,
}: {
  session: LiveSessionRoom;
  workspaceId: string;
  joined: boolean;
  network: NetworkStats;
  userId: string;
  expert: boolean;
  measurements?: ReactNode;
  capture?: ReactNode;
}) {
  const participants = {
    id: 'participants',
    label: 'Participants (' + session.participants.length + ')',
    content: <SessionParticipants session={session} userId={userId} />,
  };
  const chat = {
    id: 'chat',
    label: 'Chat',
    content: <CollaborationChat workspaceId={workspaceId} sessionId={session.id} joined={joined} />,
  };
  const notes = {
    id: 'notes',
    label: 'Notes',
    content: <SavedCaptures workspaceId={workspaceId} sessionId={session.id} />,
  };
  const tabs = expert
    ? [
        {
          id: 'measurements',
          label: 'Measurements',
          content: (
            <>
              {measurements}
              {capture}
              <details className="text-xs">
                <summary className="cursor-pointer py-2 text-muted-foreground">
                  Saved frames
                </summary>
                <SavedCaptures workspaceId={workspaceId} sessionId={session.id} />
              </details>
            </>
          ),
        },
        {
          id: 'ai',
          label: 'AI Assist',
          content: (
            <div className="space-y-2 py-6 text-center text-xs text-muted-foreground">
              <Sparkles className="mx-auto size-6" />
              <p>AI assistance is not available in this session.</p>
              <p>Use the measurement and annotation tools to document findings.</p>
            </div>
          ),
        },
        chat,
        participants,
      ]
    : [participants, chat, notes];
  return (
    <aside
      className="clinical-console min-w-0 space-y-3 text-foreground"
      aria-label={expert ? 'Expert session tools' : 'Operator session tools'}
    >
      <Card variant="outline" size="sm">
        <SessionTabs initial={expert ? 'measurements' : 'participants'} tabs={tabs} />
      </Card>
      {!expert && <SessionInfo session={session} network={network} />}
    </aside>
  );
}
