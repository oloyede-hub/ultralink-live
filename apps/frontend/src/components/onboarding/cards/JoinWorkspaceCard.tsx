'use client';

import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';

import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';

import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';

import {
  joinWorkspaceSchema,
  JoinWorkspaceSchema,
} from '@/features/workspace/join-workspace.schema';
import { useJoinWorkspace } from '@/features/workspace/hooks/useJoinWorkspace';

import type { JoinWorkspaceDto } from '@/features/workspace/types';

interface Props {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export function JoinWorkspaceDialog({ open, onOpenChange }: Props) {
  const mutation = useJoinWorkspace();

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<JoinWorkspaceSchema>({
    resolver: zodResolver(joinWorkspaceSchema),
  });

  const onSubmit = (values: JoinWorkspaceDto) => {
    mutation.mutate(values, {
      onSuccess() {
        onOpenChange(false);
      },
    });
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle>Join Workspace</DialogTitle>

          <DialogDescription>
            Enter your invitation code to join an existing workspace.
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit(onSubmit)} className="space-y-6">
          <div className="space-y-2">
            <Input placeholder="Invitation Code" {...register('code')} />

            {errors.code && <p className="text-sm text-destructive">{errors.code.message}</p>}
          </div>

          <Button type="submit" className="w-full" loading={mutation.isPending}>
            Join Workspace
          </Button>
        </form>
      </DialogContent>
    </Dialog>
  );
}
