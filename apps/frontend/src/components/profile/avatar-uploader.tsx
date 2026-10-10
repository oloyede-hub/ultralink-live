'use client';
import { useEffect, useRef, useState } from 'react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { Camera, Upload, Trash2 } from 'lucide-react';
import toast from 'react-hot-toast';
import { Button } from '@/components/ui/button';
import { Avatar, AvatarImage, AvatarFallback } from '@/components/ui/avatar';
import { profileApi } from '@/features/profile/api/profile.api';
import { useProfile } from '@/features/profile/hooks/useProfile';
import { profileKeys } from '@/features/profile/hooks/profile.keys';
import { useAuthStore } from '@/features/auth/store/auth.store';
import type { Profile } from '@/features/profile/types';

export function AvatarUploader({ compact = false }: { compact?: boolean }) {
  const { data } = useProfile();
  const fallback = useAuthStore((s) => s.profile);
  const profile = data ?? fallback;
  const input = useRef<HTMLInputElement>(null);
  const [file, setFile] = useState<File | null>(null);
  const [preview, setPreview] = useState<string>();
  const [progress, setProgress] = useState(0);
  const cache = useQueryClient();
  useEffect(() => {
    if (preview) return () => URL.revokeObjectURL(preview);
  }, [preview]);
  const save = (updated: Profile) => {
    cache.setQueryData(profileKeys.user(updated.id), updated);
    const auth = useAuthStore.getState();
    if (auth.user?.id !== updated.id) return;
    auth.setProfile(updated);
    if (auth.user?.id === updated.id) auth.setUser({ ...auth.user, avatarUrl: updated.avatarUrl });
    setFile(null);
    setPreview(undefined);
    toast.success('Profile picture updated');
  };
  const upload = useMutation({
    mutationFn: (image: File) => profileApi.updateAvatar(image, setProgress).then((r) => r.data),
    onSuccess: save,
    onError: () =>
      toast.error('Could not upload the photo. Check storage availability and try again.'),
  });
  const remove = useMutation({
    mutationFn: () => profileApi.removeAvatar().then((r) => r.data),
    onSuccess: save,
    onError: () => toast.error('Could not remove the photo'),
  });
  const busy = upload.isPending || remove.isPending;
  return (
    <div className={compact ? 'relative' : 'space-y-4'}>
      <div className="relative inline-block">
        <Avatar
          className={
            compact
              ? 'flex size-28 border-4 border-card shadow-md sm:size-36'
              : 'flex size-24 border-2 border-border'
          }
        >
          <AvatarImage
            src={preview || profile?.avatarUrl || undefined}
            alt="Your profile picture"
          />
          <AvatarFallback className="bg-accent text-2xl font-semibold text-primary">
            {`${profile?.firstName?.[0] || ''}${profile?.lastName?.[0] || ''}` || 'UL'}
          </AvatarFallback>
        </Avatar>
        <button
          type="button"
          aria-label="Choose profile picture"
          disabled={busy}
          onClick={() => input.current?.click()}
          className="absolute bottom-1 right-0 grid h-10 w-10 place-items-center rounded-full border-4 border-card bg-secondary text-foreground shadow-sm focus-visible:ring-2 focus-visible:ring-ring"
        >
          <Camera className="h-4 w-4" />
        </button>
      </div>
      <input
        ref={input}
        type="file"
        accept="image/jpeg,image/png,image/webp"
        className="sr-only"
        aria-label="Profile photo file"
        onChange={(event) => {
          const image = event.target.files?.[0];
          event.target.value = '';
          if (!image) return;
          if (
            !['image/jpeg', 'image/png', 'image/webp'].includes(image.type) ||
            image.size > 2 * 1024 * 1024 ||
            !image.size
          ) {
            toast.error('Choose a JPEG, PNG or WebP image up to 2 MB');
            return;
          }
          setFile(image);
          setPreview(URL.createObjectURL(image));
          setProgress(0);
        }}
      />
      {(!compact || file) && (
        <div className={compact ? 'mt-3 rounded-lg border bg-card p-3' : 'space-y-3'}>
          <p className="text-sm text-muted-foreground">JPEG, PNG or WebP. Maximum 2 MB.</p>
          <div className="flex flex-wrap gap-2">
            {file ? (
              <>
                <Button type="button" disabled={busy} onClick={() => upload.mutate(file)}>
                  <Upload className="h-4 w-4" />
                  {upload.isPending ? `Uploading ${progress}%` : 'Save photo'}
                </Button>
                <Button
                  type="button"
                  variant="outline"
                  disabled={busy}
                  onClick={() => {
                    setFile(null);
                    setPreview(undefined);
                  }}
                >
                  Cancel
                </Button>
              </>
            ) : (
              <Button type="button" disabled={busy} onClick={() => input.current?.click()}>
                <Upload className="h-4 w-4" />
                Upload new photo
              </Button>
            )}
            {!compact && profile?.avatarUrl && (
              <Button
                type="button"
                variant="outline"
                disabled={busy}
                onClick={() => remove.mutate()}
              >
                <Trash2 className="h-4 w-4" />
                {remove.isPending ? 'Removing…' : 'Remove'}
              </Button>
            )}
          </div>
          {file && (
            <p role="status" className="break-words text-xs text-muted-foreground">
              {file.name} · Preview ready. Save to update your profile.
            </p>
          )}
        </div>
      )}
    </div>
  );
}
