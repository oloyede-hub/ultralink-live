'use client';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import type { z } from 'zod';
import { Monitor, ShieldCheck } from 'lucide-react';
import toast from 'react-hot-toast';
import { api } from '@/lib/axios';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { changePasswordSchema } from '@/features/profile/schema/profile-edit.schema';
import { PASSWORD_REQUIREMENTS } from '@/features/auth/schemas/password.schema';
import { ProfileCard } from './profile-details';
import type { Profile } from '@/features/profile/types';

type Session = {
  id: string;
  current: boolean;
  userAgent: string | null;
  lastUsedAt: string;
  createdAt: string;
  expiresAt: string;
};
export function profileDate(value: string, timezone?: string | null) {
  try {
    return new Intl.DateTimeFormat(undefined, {
      dateStyle: 'medium',
      timeStyle: 'short',
      timeZone: timezone || undefined,
    }).format(new Date(value));
  } catch {
    return 'Unavailable';
  }
}
export function ProfileSecurity({ profile }: { profile: Profile }) {
  const cache = useQueryClient();
  const sessions = useQuery({
    queryKey: ['profile-sessions', profile.id],
    queryFn: () => api.get<Session[]>('/sessions').then((r) => r.data),
    staleTime: 0,
  });
  const revoke = useMutation({
    mutationFn: (id: string) => api.delete(`/sessions/${id}`),
    onSuccess: () => {
      void cache.invalidateQueries({ queryKey: ['profile-sessions', profile.id] });
      toast.success('Session revoked');
    },
    onError: () => toast.error('Could not revoke the session'),
  });
  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<z.infer<typeof changePasswordSchema>>({
    resolver: zodResolver(changePasswordSchema),
    defaultValues: { currentPassword: '', newPassword: '', confirmPassword: '' },
  });
  const password = useMutation({
    mutationFn: (values: z.infer<typeof changePasswordSchema>) =>
      api.post('/auth/change-password', {
        currentPassword: values.currentPassword,
        newPassword: values.newPassword,
      }),
    onSuccess: () => {
      reset();
      toast.success('Password changed. Other sessions have been signed out.');
      void sessions.refetch();
    },
    onError: () =>
      toast.error('Could not change your password. Check your current password and try again.'),
  });
  return (
    <div className="space-y-4">
      <ProfileCard title="Change Password">
        {profile.hasPassword ? (
          <form className="space-y-4" onSubmit={handleSubmit((values) => password.mutate(values))}>
            <p className="text-sm text-muted-foreground">
              {PASSWORD_REQUIREMENTS} Changing your password signs out other devices.
            </p>
            <fieldset disabled={password.isPending} className="space-y-4">
              {(['currentPassword', 'newPassword', 'confirmPassword'] as const).map((key) => (
                <div key={key}>
                  <label className="mb-2 block text-sm font-medium" htmlFor={key}>
                    {key === 'currentPassword'
                      ? 'Current password'
                      : key === 'newPassword'
                        ? 'New password'
                        : 'Confirm new password'}
                  </label>
                  <Input
                    id={key}
                    type="password"
                    autoComplete={key === 'currentPassword' ? 'current-password' : 'new-password'}
                    {...register(key)}
                    aria-invalid={Boolean(errors[key])}
                  />
                  {errors[key] && (
                    <p role="alert" className="mt-1 text-xs text-destructive">
                      {errors[key]?.message}
                    </p>
                  )}
                </div>
              ))}
            </fieldset>
            <Button disabled={password.isPending}>
              {password.isPending ? 'Changing…' : 'Change password'}
            </Button>
          </form>
        ) : (
          <p className="text-sm text-muted-foreground">
            Your account uses an external sign-in provider. Manage your password with that provider.
          </p>
        )}
      </ProfileCard>
      <ProfileCard title="Active Sessions">
        <p className="mb-4 text-sm text-muted-foreground">
          These are your active server sessions. Last activity reflects the most recent token
          refresh.
        </p>
        {sessions.isPending ? (
          <p role="status">Loading sessions…</p>
        ) : sessions.isError ? (
          <div role="alert">
            <p className="mb-2 text-sm">Sessions could not be loaded.</p>
            <Button variant="outline" onClick={() => void sessions.refetch()}>
              Retry
            </Button>
          </div>
        ) : !sessions.data?.length ? (
          <p className="text-sm text-muted-foreground">No active sessions found.</p>
        ) : (
          <ul className="divide-y divide-border">
            {sessions.data.map((session) => (
              <li
                key={session.id}
                className="flex flex-wrap items-center justify-between gap-3 py-4"
              >
                <div className="flex min-w-0 flex-1 gap-3">
                  <Monitor className="mt-1 h-5 w-5 shrink-0 text-primary" />
                  <div className="min-w-0">
                    <p className="text-sm font-medium">
                      {session.current ? 'This device' : 'Browser session'}
                    </p>
                    <p className="mt-1 break-words text-xs text-muted-foreground">
                      {session.userAgent || 'Device details unavailable'}
                    </p>
                    <p className="mt-1 text-xs text-muted-foreground">
                      Last activity: {profileDate(session.lastUsedAt, profile.timezone)}
                    </p>
                  </div>
                </div>
                {!session.current && (
                  <Button
                    variant="outline"
                    size="sm"
                    disabled={revoke.isPending}
                    onClick={() => revoke.mutate(session.id)}
                  >
                    Revoke
                  </Button>
                )}
              </li>
            ))}
          </ul>
        )}
      </ProfileCard>
      <ProfileCard title="Two-Factor Authentication">
        <div className="flex gap-3">
          <ShieldCheck className="h-5 w-5 shrink-0 text-muted-foreground" />
          <p className="text-sm text-muted-foreground">
            Two-factor authentication is not currently available.
          </p>
        </div>
      </ProfileCard>
    </div>
  );
}
