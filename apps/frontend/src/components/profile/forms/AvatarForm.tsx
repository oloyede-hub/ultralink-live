'use client';

import Image from 'next/image';
import { useRef, useState } from 'react';
import { Camera, Upload, User } from 'lucide-react';
import { useFormContext } from 'react-hook-form';

import { Button } from '@/components/ui/button';

import type { CompleteProfileSchema } from '@/features/profile/schema/complete-profile.schema';

export function AvatarForm() {
  const inputRef = useRef<HTMLInputElement | null>(null);

  const [preview, setPreview] = useState<string | null>(null);

  const { setValue } = useFormContext<CompleteProfileSchema>();

  function handleFileChange(event: React.ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];

    if (!file) return;

    const url = URL.createObjectURL(file);

    setPreview(url);

    setValue('avatarUrl', url, {
      shouldDirty: true,
      shouldValidate: true,
    });
  }

  return (
    <div className="flex flex-col items-center gap-6">
      <div className="relative">
        <div className="flex-center h-32 w-32 overflow-hidden rounded-full border border-border bg-muted">
          {preview ? (
            <Image
              src={preview}
              alt="Profile preview"
              className="h-full w-full object-cover"
              width={128}
              height={128}
            />
          ) : (
            <User className="h-12 w-12 text-muted-foreground" />
          )}
        </div>

        <button
          type="button"
          onClick={() => inputRef.current?.click()}
          className="focus-button flex-center absolute bottom-0 right-0 h-10 w-10 rounded-full border border-border bg-background shadow-sm transition-colors hover:bg-accent"
        >
          <Camera className="h-4 w-4" />
        </button>
      </div>

      <input
        ref={inputRef}
        type="file"
        accept="image/*"
        className="hidden"
        onChange={handleFileChange}
      />

      <div className="max-w-md space-y-2 text-center">
        <h3 className="font-medium">Upload a professional photo</h3>

        <p className="text-sm text-muted-foreground">
          Use a clear headshot with good lighting. This photo will be visible to members of your
          workspace during collaboration.
        </p>
      </div>

      <Button type="button" variant="outline" onClick={() => inputRef.current?.click()}>
        <Upload className="mr-2 h-4 w-4" />
        Choose Photo
      </Button>
    </div>
  );
}
