import Link from 'next/link';
import { useEffect, useState } from 'react';
import { Button } from '@/components/ui/button';
import type { LiveSessionRoom } from '@/components/request-live-expert/request-live-expert.types';
export function SessionHeader({
  session,
  workspaceId,
  status,
  onLeave,
}: {
  session: LiveSessionRoom;
  workspaceId: string;
  status: string;
  onLeave: () => void;
}) {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const timer = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(timer);
  }, []);
  const seconds = session.startedAt
    ? Math.max(
        0,
        Math.floor(
          ((session.endedAt ? new Date(session.endedAt).getTime() : now) -
            new Date(session.startedAt).getTime()) /
            1000,
        ),
      )
    : 0;
  return (
    <header className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-slate-700 bg-slate-900 p-3 text-slate-100">
      <div className="flex flex-wrap items-center gap-3">
        <h1 className="text-lg font-semibold">Live Collaboration</h1>
        <span className="rounded-md bg-emerald-500/15 px-2 py-1 text-xs text-emerald-300">
          {status}
        </span>
        <span className="text-xs tabular-nums">
          {Math.floor(seconds / 3600)
            .toString()
            .padStart(2, '0')}
          :{Math.floor(seconds / 60) % 60 < 10 ? '0' : ''}
          {Math.floor(seconds / 60) % 60}:{String(seconds % 60).padStart(2, '0')}
        </span>
      </div>
      <div className="min-w-0 text-xs">
        <p>
          {session.reference} - {session.priority}
        </p>
        <p className="max-w-80 truncate text-slate-400">{session.title}</p>
      </div>
      <p className="text-xs">Patient: {session.patientReference || 'Not provided'}</p>
      <div className="flex gap-2">
        <Button asChild size="sm" variant="outline">
          <Link href={'/dashboard/cases/' + session.caseId + '?workspace=' + workspaceId}>
            View Case
          </Link>
        </Button>
        <Button size="sm" variant="destructive" onClick={onLeave}>
          Leave
        </Button>
      </div>
    </header>
  );
}
