import { useState } from 'react';
import { Button } from '@/components/ui/button';
import type { LiveSessionRoom } from '@/components/request-live-expert/request-live-expert.types';
import type { NetworkStats } from './media.types';
import { CollaborationChat } from './collaboration-chat';
export function SessionPanel({
  session,
  workspaceId,
  joined,
  network,
}: {
  session: LiveSessionRoom;
  workspaceId: string;
  joined: boolean;
  network: NetworkStats;
}) {
  const [tab, setTab] = useState('participants');
  return (
    <aside className="space-y-4 rounded-lg border border-slate-700 bg-slate-900 p-3 text-slate-100">
      <div className="flex gap-1">
        {['participants', 'chat', 'session info'].map((value) => (
          <Button
            key={value}
            size="xs"
            variant={tab === value ? 'primary' : 'ghost'}
            className="capitalize"
            onClick={() => setTab(value)}
          >
            {value}
          </Button>
        ))}
      </div>
      {tab === 'participants' ? (
        <div className="space-y-3">
          {session.participants.map((person) => (
            <div key={person.id} className="flex items-center gap-2 border-b border-slate-700 pb-3">
              <span
                className={
                  'size-2 rounded-full ' + (person.online ? 'bg-emerald-400' : 'bg-slate-500')
                }
              />
              <div>
                <p className="text-sm font-medium">{person.name}</p>
                <p className="text-xs capitalize text-slate-400">
                  {person.role === 'HOST' ? 'Operator / host' : person.role.toLowerCase()}
                </p>
              </div>
            </div>
          ))}
        </div>
      ) : tab === 'chat' ? (
        <CollaborationChat workspaceId={workspaceId} sessionId={session.id} joined={joined} />
      ) : (
        <dl className="space-y-3 text-xs">
          <div>
            <dt className="text-slate-400">Started</dt>
            <dd>
              {session.startedAt ? new Date(session.startedAt).toLocaleString() : 'Not started'}
            </dd>
          </div>
          <div>
            <dt className="text-slate-400">Network</dt>
            <dd className="capitalize">
              {network.quality}
              {network.latencyMs !== undefined ? ' - ' + Math.round(network.latencyMs) + ' ms' : ''}
            </dd>
          </div>
          <div>
            <dt className="text-slate-400">Current media upload</dt>
            <dd>
              {network.uploadKbps !== undefined
                ? Math.round(network.uploadKbps) + ' kbps'
                : 'Waiting for media'}
            </dd>
          </div>
          <div>
            <dt className="text-slate-400">Recording</dt>
            <dd>Off</dd>
          </div>
        </dl>
      )}
    </aside>
  );
}
