import Link from 'next/link';
import type { ReactNode } from 'react';
import { CheckCircle2, LogOut } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import type { LiveSessionRoom } from '@/features/live-collaboration/types/live-expert.types';
import { SessionNavigation } from './session-navigation';
import { useSessionClock } from './use-session-clock';
export function SessionHeader({
  session,
  workspaceId,
  status,
  onLeave,
  settings,
}: {
  session: LiveSessionRoom;
  workspaceId: string;
  status: string;
  onLeave: () => void;
  settings?: ReactNode;
}) {
  const duration = useSessionClock(session.startedAt, session.endedAt);
  const healthy = ['LIVE', 'READY TO JOIN'].includes(status);
  return (
    <header className="flex flex-wrap items-center gap-x-6 gap-y-3 border-b border-border bg-card px-3 py-2 text-foreground">
      <div className="flex items-center gap-2">
        <SessionNavigation />
        <h1 className="text-base font-semibold sm:text-lg">Live Collaboration</h1>
        <Badge size="sm" variant={healthy ? 'success' : 'ghost'}>
          {healthy && <CheckCircle2 className="size-3" />}
          {status === 'READY TO JOIN' ? 'Ready to join' : status}
        </Badge>
        {session.startedAt && (
          <span className="rounded-md bg-secondary px-2 py-1 text-xs tabular-nums">{duration}</span>
        )}
      </div>
      <div className="min-w-0 flex-1 text-xs">
        <div className="flex items-center gap-2">
          <span className="font-semibold">Case: {session.reference}</span>
          {session.priority && (
            <Badge
              size="sm"
              variant={
                ['HIGH', 'EMERGENCY'].includes(session.priority) ? 'destructive' : 'secondary'
              }
            >
              {session.priority === 'HIGH' ? 'Urgent' : session.priority.toLowerCase()}
            </Badge>
          )}
        </div>
        <p className="mt-1 max-w-80 truncate text-muted-foreground" title={session.title}>
          {session.title}
        </p>
      </div>
      <p className="text-xs">
        <span className="text-muted-foreground">Patient: </span>
        {session.patientReference || 'Not provided'}
      </p>
      <div className="ml-auto flex items-center gap-2">
        {settings}
        <Button asChild size="sm" variant="outline">
          <Link href={'/dashboard/cases/' + session.caseId + '?workspace=' + workspaceId}>
            View Case
          </Link>
        </Button>
        <Button size="sm" variant="destructive" leftIcon={<LogOut />} onClick={onLeave}>
          Leave
        </Button>
      </div>
    </header>
  );
}
