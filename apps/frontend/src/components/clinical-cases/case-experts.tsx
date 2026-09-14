'use client';
import { Button } from '@/components/ui/button';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import type { CaseListItem } from '@/features/clinical-case/case-list.api';
export function CaseExperts({
  item,
  canManage,
  onAssign,
}: {
  item: CaseListItem;
  canManage: boolean;
  onAssign: (item: CaseListItem) => void;
}) {
  const first = item.experts[0];
  return (
    <div className="flex items-center gap-2">
      <div className="flex -space-x-2">
        {(first ? item.experts.slice(0, 2) : [null]).map((expert, index) => (
          <Avatar key={expert?.id || index} className="size-8 border-2 border-background">
            <AvatarImage src={expert?.avatarUrl || undefined} alt="" />
            <AvatarFallback>
              {expert
                ? expert.name
                    .split(' ')
                    .map((word) => word[0])
                    .slice(0, 2)
                    .join('')
                : '?'}
            </AvatarFallback>
          </Avatar>
        ))}
      </div>
      <div className="space-y-0.5 text-xs">
        {item.experts.length > 1 ? (
          <Popover>
            <PopoverTrigger asChild>
              <Button variant="link" className="h-auto p-0 text-xs">
                {item.experts.length} experts
              </Button>
            </PopoverTrigger>
            <PopoverContent className="w-64 space-y-3">
              <p className="text-sm font-semibold">Assigned experts</p>
              {item.experts.map((expert) => (
                <div key={expert.id}>
                  <p className="text-sm font-medium">{expert.name}</p>
                  <p className="text-xs capitalize text-muted-foreground">
                    {expert.profession || expert.title}
                  </p>
                </div>
              ))}
            </PopoverContent>
          </Popover>
        ) : (
          <p className="font-medium">{first?.name || 'Unassigned'}</p>
        )}
        {first ? (
          <p className="capitalize text-muted-foreground">{first.profession || first.title}</p>
        ) : (
          canManage &&
          !['COMPLETED', 'CANCELLED'].includes(item.status) && (
            <Button variant="link" className="h-auto p-0 text-xs" onClick={() => onAssign(item)}>
              Assign an expert
            </Button>
          )
        )}
      </div>
    </div>
  );
}
