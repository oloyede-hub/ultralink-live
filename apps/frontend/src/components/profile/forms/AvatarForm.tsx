'use client';

import { useRef, useState } from 'react';
import { Camera, Upload, User } from 'lucide-react';

import { Button } from '@/components/ui/button';

export function AvatarForm() {
  const inputRef = useRef<HTMLInputElement | null>(null);
  const [preview, setPreview] = useState<string | null>(null);

  function handleFileChange(event: React.ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];

    if (!file) return;

    const url = URL.createObjectURL(file);
    setPreview(url);
  }

  return (
    <div className="flex flex-col items-center gap-6">
      <div className="relative">
        <div className="flex-center h-32 w-32 overflow-hidden rounded-full border border-border bg-muted">
          {preview ? (
            <img src={preview} alt="Profile preview" className="h-full w-full object-cover" />
          ) : (
            <User className="h-12 w-12 text-muted-foreground" />
          )}
        </div>

        <button
          type="button"
          onClick={() => inputRef.current?.click()}
          className="focus-button flex-center absolute right-0 bottom-0 h-10 w-10 rounded-full border border-border bg-background shadow-sm transition-colors hover:bg-accent"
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
