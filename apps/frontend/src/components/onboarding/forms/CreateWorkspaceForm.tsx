'use client';

import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';

import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Button } from '@/components/ui/button';

import { createWorkspaceSchema } from '@/features/workspace/schemas';
import type { CreateWorkspaceDto } from '@/features/workspace/types';

import { useCreateWorkspace } from '@/features/workspace/hooks/useCreateWorkspace';

interface CreateWorkspaceFormProps {
  onSuccess?: () => void;
}

export function CreateWorkspaceForm({ onSuccess }: CreateWorkspaceFormProps): React.JSX.Element {
  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<CreateWorkspaceDto>({
    defaultValues: {
      name: '',
      slug: '',
      description: '',
      logoUrl: '',
    },
    resolver: zodResolver(createWorkspaceSchema),
  });

  const createWorkspace = useCreateWorkspace();

  const onSubmit = (data: CreateWorkspaceDto) => {
    const payload = {
      ...data,
      slug: data.slug?.trim() ? data.slug.trim() : undefined,
      description: data.description?.trim() ? data.description.trim() : undefined,
      logoUrl: data.logoUrl?.trim() ? data.logoUrl.trim() : undefined,
    };

    createWorkspace.mutate(payload, {
      onSuccess: () => {
        onSuccess?.();
      },
    });
  };

  return (
    <form onSubmit={handleSubmit(onSubmit)} className="space-y-6">
      <div className="space-y-2">
        <label htmlFor="workspace-name" className="text-sm font-medium">
          Workspace name
        </label>
        <Input id="workspace-name" placeholder="Radiology Center" {...register('name')} />
        {errors.name ? <p className="text-sm text-destructive">{errors.name.message}</p> : null}
      </div>

      <div className="space-y-2">
        <label htmlFor="workspace-slug" className="text-sm font-medium">
          Workspace slug
        </label>
        <Input id="workspace-slug" placeholder="radiology-center" {...register('slug')} />
        {errors.slug ? <p className="text-sm text-destructive">{errors.slug.message}</p> : null}
      </div>

      <div className="space-y-2">
        <label htmlFor="workspace-description" className="text-sm font-medium">
          Description
        </label>
        <Textarea
          id="workspace-description"
          placeholder="Describe your workspace"
          {...register('description')}
        />
        {errors.description ? (
          <p className="text-sm text-destructive">{errors.description.message}</p>
        ) : null}
      </div>

      <div className="space-y-2">
        <label htmlFor="workspace-logo" className="text-sm font-medium">
          Logo URL
        </label>
        <Input
          id="workspace-logo"
          placeholder="https://example.com/logo.png"
          {...register('logoUrl')}
        />
        {errors.logoUrl ? (
          <p className="text-sm text-destructive">{errors.logoUrl.message}</p>
        ) : null}
      </div>

      <Button type="submit" className="w-full" loading={createWorkspace.isPending}>
        Create Workspace
      </Button>
    </form>
  );
}
