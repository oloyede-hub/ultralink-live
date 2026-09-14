'use client';
import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Card } from '@/components/shared/Card/card';
import { EmptyState } from '@/components/shared/EmptyState/empty-state';
import { AppLoading } from '@/components/common/loader';
import { caseListApi, type CaseListItem } from '@/features/clinical-case/case-list.api';
import { collaborationError } from '@/components/schedule-collaboration/collaboration.api';

export type AssignmentTarget = Pick<
  CaseListItem,
  'id' | 'workspaceId' | 'title' | 'reference' | 'experts'
>;

export function AssignExpertDialog({
  item,
  onClose,
}: {
  item: AssignmentTarget;
  onClose: () => void;
}) {
  const [search, setSearch] = useState('');
  const client = useQueryClient();
  const experts = useQuery({
    queryKey: ['case-experts', item.workspaceId],
    queryFn: () => caseListApi.experts(item.workspaceId),
  });
  const assign = useMutation({
    mutationFn: (expertId: string) => caseListApi.assign(item.workspaceId, item.id, expertId),
    onSuccess: async () => {
      await Promise.all([
        client.invalidateQueries({ queryKey: ['clinical-cases', item.workspaceId] }),
        client.invalidateQueries({ queryKey: ['clinical-case', item.workspaceId, item.id] }),
        client.invalidateQueries({
          queryKey: ['collaboration-experts', item.workspaceId, item.id],
        }),
      ]);
      toast.success('Expert assigned to the case.');
      onClose();
    },
  });
  const filtered = experts.data?.filter((expert) =>
    `${expert.name} ${expert.profession} ${expert.specialty}`
      .toLowerCase()
      .includes(search.toLowerCase()),
  );
  return (
    <Dialog
      open
      onOpenChange={(open) => {
        if (!open && !assign.isPending) onClose();
      }}
    >
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Assign expert</DialogTitle>
          <DialogDescription>
            {item.title} · {item.reference}
          </DialogDescription>
        </DialogHeader>
        <Input
          aria-label="Search experts to assign"
          placeholder="Search workspace experts..."
          value={search}
          onChange={(event) => setSearch(event.target.value)}
        />
        {experts.isPending ? (
          <AppLoading message="Loading experts..." />
        ) : experts.isError ? (
          <EmptyState
            title="Unable to load experts"
            description="Please try again."
            action={<Button onClick={() => void experts.refetch()}>Try again</Button>}
          />
        ) : (
          <div className="max-h-80 space-y-2 overflow-y-auto">
            {filtered?.map((expert) => {
              const assigned = item.experts.some((existing) => existing.id === expert.id);
              return (
                <Card key={expert.id} variant="outline" className="flex items-center gap-3 p-3">
                  <Avatar>
                    <AvatarImage src={expert.avatarUrl || undefined} alt="" />
                    <AvatarFallback>{expert.name[0]}</AvatarFallback>
                  </Avatar>
                  <div className="min-w-0 flex-1">
                    <p className="text-sm font-medium">{expert.name}</p>
                    <p className="text-xs capitalize text-muted-foreground">
                      {expert.profession || expert.title}
                    </p>
                  </div>
                  <Button
                    size="sm"
                    disabled={assigned || assign.isPending}
                    onClick={() => assign.mutate(expert.id)}
                  >
                    {assigned
                      ? 'Assigned'
                      : assign.isPending && assign.variables === expert.id
                        ? 'Assigning...'
                        : 'Assign'}
                  </Button>
                </Card>
              );
            })}
            {!filtered?.length && (
              <EmptyState
                title="No experts found"
                description="An expert must be a member of this workspace to receive a case assignment."
              />
            )}
          </div>
        )}
        {assign.error && (
          <p role="alert" className="text-sm text-destructive">
            {collaborationError(assign.error)}
          </p>
        )}
        <Button variant="outline" disabled={assign.isPending} onClick={onClose}>
          Close
        </Button>
      </DialogContent>
    </Dialog>
  );
}
