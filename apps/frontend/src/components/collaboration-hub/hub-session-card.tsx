import { useEffect, useState } from 'react';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Badge } from '@/components/ui/badge';
import { Card } from '@/components/shared/Card/card';
import { watTime } from '@/features/live-collaboration/lib/collaboration.utils';
import { hubDate, type HubItem } from './hub.utils';
import { HubItemActions } from './hub-item-actions';
const statuses: Record<HubItem['status'], string> = {
  ACTIVE: 'Live',
  WAITING: 'Ready to join',
  ENDED: 'Ended',
  PENDING: 'Awaiting expert',
  ACCEPTED: 'Confirmed',
  DECLINED: 'Declined',
  EXPIRED: 'Expired',
  CANCELLED: 'Cancelled',
};
export function HubStatus({ item }: { item: HubItem }) {
  return (
    <Badge
      size="sm"
      variant={
        item.status === 'ACTIVE'
          ? 'destructive'
          : item.status === 'PENDING'
            ? 'warning'
            : ['ACCEPTED', 'WAITING'].includes(item.status)
              ? 'success'
              : 'ghost'
      }
    >
      {item.canRespond ? 'Awaiting your response' : statuses[item.status]}
    </Badge>
  );
}
function ElapsedTime({ startedAt }: { startedAt: string }) {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const timer = window.setInterval(() => setNow(Date.now()), 1000);
    return () => window.clearInterval(timer);
  }, []);
  const seconds = Math.max(0, Math.floor((now - new Date(startedAt).getTime()) / 1000));
  return (
    <span className="text-xs tabular-nums text-destructive">
      {Math.floor(seconds / 60)}:{String(seconds % 60).padStart(2, '0')} elapsed
    </span>
  );
}
export function HubSessionCard({ item }: { item: HubItem }) {
  return (
    <Card variant="outline" className="space-y-3 bg-muted/15 p-3.5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <HubStatus item={item} />
        {item.status === 'ACTIVE' && item.startsAt && <ElapsedTime startedAt={item.startsAt} />}
      </div>
      {item.kind === 'scheduled' && item.startsAt && (
        <p className="text-xs font-medium text-muted-foreground">
          {hubDate(item.startsAt)} · {watTime(item.startsAt)} WAT
        </p>
      )}
      <div className="flex items-start gap-3">
        <div className="min-w-0 flex-1">
          <h3 className="break-words text-sm font-semibold leading-5">{item.caseTitle}</h3>
          <p className="mt-1 text-xs text-muted-foreground">Case #{item.caseReference}</p>
        </div>
        {item.experts[0] && item.kind === 'session' && (
          <Avatar className="size-10">
            <AvatarImage src={item.experts[0].avatarUrl || undefined} alt="" />
            <AvatarFallback>{item.experts[0].name.slice(0, 1)}</AvatarFallback>
          </Avatar>
        )}
      </div>
      <div className="space-y-1 text-xs text-muted-foreground">
        <p>
          {item.incoming && item.requesterName
            ? 'Requested by: ' + item.requesterName
            : item.experts.map((e) => e.name).join(', ') || 'No expert assigned'}
        </p>
        {item.expertise && <p>Expertise: {item.expertise}</p>}
        <p>{item.workspaceName}</p>
        {item.kind === 'request' && (
          <p>
            Requested {hubDate(item.createdAt)} · {watTime(item.createdAt)}
          </p>
        )}
      </div>
      <HubItemActions item={item} />
    </Card>
  );
}
