import Image from 'next/image';
import { MessageSquare, Users, PhoneOff, Signal } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import type { LiveSessionRoom } from '@/features/live-collaboration/types/live-expert.types';
import type { NetworkStats } from '@/features/live-collaboration/types/media.types';
import type { DrawerTab } from './room/collaboration-drawer';
import { useSessionClock } from './use-session-clock';

export function SessionHeader({
  session,
  status,
  onLeave,
  network,
  tab,
  onTab,
}: {
  session: LiveSessionRoom;
  workspaceId: string;
  status: string;
  onLeave: () => void;
  network: NetworkStats;
  tab: DrawerTab | null;
  onTab: (tab: DrawerTab | null) => void;
}) {
  const duration = useSessionClock(session.startedAt, session.endedAt);
  return (
    <header className="flex shrink-0 flex-wrap items-center gap-2 border-b border-border bg-card px-3 py-2 sm:gap-3 sm:px-4">
      <div className="flex items-center gap-2 sm:border-r sm:border-border sm:pr-3">
        <Image src="/core/logo-oollapse.png" width={28} height={28} alt="" />
        <span className="hidden text-lg font-semibold tracking-tight sm:inline">UltraLink</span>
      </div>
      <button
        type="button"
        onClick={() => onTab(tab === 'case' ? null : 'case')}
        aria-label="Open case details"
        className="max-w-28 truncate rounded-md text-xs font-semibold focus-visible:outline-2 focus-visible:outline-primary"
      >
        {session.reference}
      </button>
      <h1
        className="hidden min-w-0 max-w-48 truncate border-l border-border pl-3 text-xs xl:max-w-64 text-muted-foreground lg:block"
        title={session.title}
      >
        {session.title}
      </h1>
      <Badge size="sm" variant={status === 'LIVE' ? 'success' : 'ghost'}>
        {status === 'LIVE' && <span className="size-1.5 rounded-full bg-success" />}
        {status === 'READY TO JOIN' ? 'Ready to join' : status}
      </Badge>
      {session.startedAt && (
        <span className="hidden text-xs tabular-nums sm:inline">{duration}</span>
      )}
      <div className="ml-auto flex items-center gap-1 sm:gap-3">
        <span
          title="Media network quality"
          className={
            'hidden items-center gap-2 text-xs capitalize md:flex ' +
            (network.quality === 'good' ? 'text-success' : 'text-muted-foreground')
          }
        >
          <Signal className="size-4" />
          {network.quality}
        </span>
        <Button
          variant="ghost"
          size="sm"
          aria-label="Participants"
          aria-pressed={tab === 'participants'}
          title="Participants"
          onClick={() => onTab(tab === 'participants' ? null : 'participants')}
        >
          <Users />
          {session.participants.filter((p) => p.online).length}
        </Button>
        <Button
          variant="ghost"
          size="icon"
          aria-label="Chat"
          aria-pressed={tab === 'chat'}
          title="Chat"
          onClick={() => onTab(tab === 'chat' ? null : 'chat')}
        >
          <MessageSquare />
        </Button>
        <Button
          size="sm"
          variant="outline"
          className="border-destructive/70 bg-destructive/10 text-destructive hover:bg-destructive/20"
          leftIcon={<PhoneOff />}
          onClick={onLeave}
        >
          Leave
        </Button>
      </div>
    </header>
  );
}
