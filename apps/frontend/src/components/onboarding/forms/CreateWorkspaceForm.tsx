'use client';

import Image from 'next/image';
import { Upload } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';

import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Button } from '@/components/ui/button';

import { createWorkspaceSchema } from '@/features/workspace/schemas';
import type { CreateWorkspaceDto } from '@/features/workspace/types';

import { useCreateWorkspace } from '@/features/workspace/hooks/useCreateWorkspace';
import { workspaceApi } from '@/features/workspace/api/workspace.api';

interface CreateWorkspaceFormProps {
  onSuccess?: () => void;
}

export function CreateWorkspaceForm({ onSuccess }: CreateWorkspaceFormProps): React.JSX.Element {
  const {
    register,
    handleSubmit,
    getValues,
    setValue,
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
  const logoInputRef = useRef<HTMLInputElement | null>(null);
  const [logoPreview, setLogoPreview] = useState<string | null>(null);
  const [isUploadingLogo, setIsUploadingLogo] = useState(false);
  const [logoUploadError, setLogoUploadError] = useState<string | null>(null);

  useEffect(() => {
    return () => {
      if (logoPreview?.startsWith('blob:')) URL.revokeObjectURL(logoPreview);
    };
  }, [logoPreview]);

  const nameField = register('name');

  const slugify = (value: string) =>
    value
      .trim()
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/(^-|-$)/g, '')
      .slice(0, 50)
      .replace(/-$/, '');

  const handleLogoChange = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file) return;

    const previousLogoUrl = getValues('logoUrl');
    setLogoPreview(URL.createObjectURL(file));
    setLogoUploadError(null);
    setIsUploadingLogo(true);
    try {
      const { logoUrl } = await workspaceApi.uploadLogo(file);
      setValue('logoUrl', logoUrl, { shouldDirty: true, shouldValidate: true });
      setLogoPreview(logoUrl);
    } catch {
      setLogoPreview(previousLogoUrl || null);
      setLogoUploadError('Logo upload failed. Please try again.');
    } finally {
      setIsUploadingLogo(false);
    }
  };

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
        <Input
          id="workspace-name"
          placeholder="Radiology Center"
          {...nameField}
          onChange={(event) => {
            void nameField.onChange(event);
            setValue('slug', slugify(event.target.value), {
              shouldDirty: true,
              shouldValidate: true,
            });
          }}
        />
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
          Workspace logo
        </label>
        <input
          ref={logoInputRef}
          id="workspace-logo"
          type="file"
          accept="image/jpeg,image/png,image/webp,image/gif"
          className="sr-only"
          onChange={handleLogoChange}
        />
        <div className="flex items-center gap-3">
          {logoPreview ? (
            <Image
              src={logoPreview}
              alt="Workspace logo preview"
              width={48}
              height={48}
              unoptimized
              className="size-12 rounded-md border border-border object-cover"
            />
          ) : null}
          <Button
            type="button"
            variant="outline"
            onClick={() => logoInputRef.current?.click()}
            disabled={isUploadingLogo}
          >
            <Upload className="mr-2 size-4" />
            {isUploadingLogo ? 'Uploading...' : 'Choose image'}
          </Button>
        </div>
        {logoUploadError ? <p className="text-sm text-destructive">{logoUploadError}</p> : null}
        {errors.logoUrl ? (
          <p className="text-sm text-destructive">{errors.logoUrl.message}</p>
        ) : null}
      </div>

      <Button
        type="submit"
        className="w-full"
        loading={createWorkspace.isPending}
        disabled={isUploadingLogo}
      >
        Create Workspace
      </Button>
    </form>
  );
}
