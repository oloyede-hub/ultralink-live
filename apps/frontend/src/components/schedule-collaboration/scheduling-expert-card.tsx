'use client';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Badge } from '@/components/ui/badge';
import { StatusDot } from '@/components/shared/StatusDot/status-dot';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogTrigger,
} from '@/components/ui/dialog';
import { Card } from '@/components/shared/Card/card';
import { SPECIALTIES } from '@/constants/specialties';
import type { ExpertProfile } from '@/components/request-live-expert/request-live-expert.types';
export function expertDescription(expert: ExpertProfile) {
  return [
    (expert.profession || expert.title).replaceAll('-', ' '),
    SPECIALTIES.find((s) => s.value === expert.specialty)?.label || expert.specialty,
  ]
    .filter(Boolean)
    .join(' · ');
}
export function SchedulingExpertCard({
  expert,
  onSelect,
}: {
  expert: ExpertProfile;
  onSelect?: () => void;
}) {
  return (
    <Card variant="outline" className="flex items-center gap-3 p-4">
      <Avatar size="lg" className="rounded-xl">
        <AvatarImage src={expert.avatarUrl || undefined} alt={expert.name} />
        <AvatarFallback>
          {expert.name
            .split(' ')
            .map((word) => word[0])
            .slice(0, 2)
            .join('')}
        </AvatarFallback>
      </Avatar>
      <div className="min-w-0 flex-1">
        <div className="flex flex-wrap items-center gap-2">
          <p className="text-sm font-semibold">{expert.name}</p>
          {onSelect && (
            <Badge variant="success" size="sm">
              <StatusDot variant="success" size="xs" />
              Online now
            </Badge>
          )}
        </div>
        <p className="mt-1 text-xs capitalize leading-relaxed text-muted-foreground">
          {expertDescription(expert)}
        </p>
      </div>
      {onSelect ? (
        <Button size="sm" onClick={onSelect}>
          Select
        </Button>
      ) : (
        <Dialog>
          <DialogTrigger asChild>
            <Button variant="link" size="sm" className="px-0">
              View profile
            </Button>
          </DialogTrigger>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>{expert.name}</DialogTitle>
              <DialogDescription className="capitalize">
                {expertDescription(expert)}
              </DialogDescription>
            </DialogHeader>
            <p className="text-sm text-muted-foreground">
              Platform expert available for scheduled collaboration.
            </p>
          </DialogContent>
        </Dialog>
      )}
    </Card>
  );
}
