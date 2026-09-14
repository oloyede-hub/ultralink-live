import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { StatusBadge } from '@/components/shared/StatusBadge/status-badge';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog';
import { SPECIALTIES } from '@/constants/specialties';
import type { ExpertProfile } from '@/components/request-live-expert/request-live-expert.types';
import type { AssignmentExpert } from './assignment.api';

export const specialtyLabel = (value: string) =>
  SPECIALTIES.find((entry) => entry.value === value)?.label || value;
export function ExpertIdentity({ expert }: { expert: ExpertProfile }) {
  return (
    <div className="flex min-w-0 items-center gap-3">
      <Avatar className="size-12 shrink-0 rounded-xl">
        <AvatarImage src={expert.avatarUrl || undefined} alt="" />
        <AvatarFallback>
          {expert.name
            .split(' ')
            .map((word) => word[0])
            .slice(0, 2)
            .join('')}
        </AvatarFallback>
      </Avatar>
      <div className="min-w-0 space-y-1">
        <div className="flex flex-wrap items-center gap-2">
          <p className="text-sm font-semibold">{expert.name}</p>
          <StatusBadge variant={expert.online ? 'success' : 'neutral'} size="sm">
            {expert.online ? 'Online now' : 'Offline'}
          </StatusBadge>
        </div>
        <p className="text-xs capitalize text-muted-foreground">
          {(expert.profession || expert.title).replaceAll('-', ' ')} ·{' '}
          {specialtyLabel(expert.specialty)}
        </p>
      </div>
    </div>
  );
}
export function ExpertProfileButton({ expert }: { expert: ExpertProfile | AssignmentExpert }) {
  return (
    <Dialog>
      <DialogTrigger asChild>
        <Button type="button" variant="outline" size="sm" className="text-primary">
          View Profile
        </Button>
      </DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{expert.name}</DialogTitle>
          <DialogDescription>Expert profile</DialogDescription>
        </DialogHeader>
        <ExpertIdentity expert={expert} />
        {'hospital' in expert && (
          <dl className="space-y-2 text-sm">
            <dt className="text-muted-foreground">Institution</dt>
            <dd>{expert.hospital || 'Not provided'}</dd>
            <dt className="text-muted-foreground">Location</dt>
            <dd>{expert.country || 'Not provided'}</dd>
          </dl>
        )}
      </DialogContent>
    </Dialog>
  );
}
