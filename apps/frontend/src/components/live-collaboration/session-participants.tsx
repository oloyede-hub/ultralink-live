import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Badge } from '@/components/ui/badge';
import type { LiveSessionRoom } from '@/features/live-collaboration/types/live-expert.types';
export function SessionParticipants({
  session,
  userId,
}: {
  session: LiveSessionRoom;
  userId: string;
}) {
  return (
    <ul className="divide-y divide-border">
      {session.participants.map((person) => (
        <li key={person.id} className="flex items-center gap-3 py-3 first:pt-0">
          <Avatar size="sm">
            <AvatarImage src={person.avatarUrl || undefined} alt="" />
            <AvatarFallback>
              {person.name
                .split(' ')
                .map((n) => n[0])
                .slice(0, 2)
                .join('')}
            </AvatarFallback>
          </Avatar>
          <div className="min-w-0 flex-1">
            <p className="text-xs font-semibold">
              {person.name}
              {person.userId === userId ? ' (You)' : ''}
            </p>
            <p className="mt-1 text-xs capitalize text-muted-foreground">
              {person.role === 'HOST' ? 'Operator / host' : person.role.toLowerCase()}
            </p>
          </div>
          <Badge size="sm" variant={person.online ? 'success' : 'ghost'}>
            {person.online ? 'Online' : 'Offline'}
          </Badge>
        </li>
      ))}
    </ul>
  );
}
