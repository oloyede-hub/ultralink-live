'use client';
import Image from 'next/image';
import { useRouter, useSearchParams } from 'next/navigation';
import { useQuery } from '@tanstack/react-query';
import { Tabs } from 'radix-ui';
import {
  UserRound,
  BriefcaseBusiness,
  Building2,
  ShieldCheck,
  Bell,
  SlidersHorizontal,
  Check,
  Pencil,
  LockKeyhole,
  ChevronRight,
  Mail,
  CalendarDays,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { useProfile } from '@/features/profile/hooks/useProfile';
import { useAuthStore } from '@/features/auth/store/auth.store';
import { getWorkspaceRole } from '@/features/workspace/workspace-role';
import type { WorkspaceResponse } from '@/features/workspace/types';
import { api } from '@/lib/axios';
import { ProfileCard, ProfileDetails } from './profile-details';
import { AvatarUploader } from './avatar-uploader';
import { ProfileSecurity, profileDate } from './profile-security';
import { ProfilePreferences } from './profile-preferences';

const tabs = [
  ['personal', 'Personal Information', UserRound],
  ['professional', 'Professional Profile', BriefcaseBusiness],
  ['workspaces', 'Workspace Roles', Building2],
  ['security', 'Security', ShieldCheck],
  ['notifications', 'Notifications', Bell],
  ['preferences', 'Preferences', SlidersHorizontal],
] as const;
type Membership = { id: string; role: string; joinedAt: string; workspace: WorkspaceResponse };
export function ProfilePage() {
  const router = useRouter();
  const params = useSearchParams();
  const query = useProfile();
  const userId = useAuthStore((s) => s.user?.id);
  const workspace = useAuthStore((s) => s.currentWorkspace);
  const member = useAuthStore((s) => s.currentMember);
  const memberships = useQuery({
    queryKey: ['profile-memberships', userId],
    queryFn: () => api.get<Membership[]>('/profile/workspaces').then((r) => r.data),
    enabled: Boolean(userId),
    staleTime: 30_000,
  });
  const selected = params.get('tab');
  const tab = tabs.some(([id]) => id === selected) ? selected! : 'personal';
  const navigate = (value: string, edit = false) => {
    const next = new URLSearchParams(params);
    next.set('tab', value);
    if (edit) next.set('edit', 'true');
    else next.delete('edit');
    router.replace(`/profile?${next}`, { scroll: false });
  };
  const switchWorkspace = (membership: Membership) => {
    useAuthStore
      .getState()
      .setCurrentWorkspace(membership.workspace, { id: membership.id, role: membership.role });
    router.push('/dashboard');
  };
  if (query.isPending)
    return (
      <div
        className="animate-pulse space-y-5 p-4 sm:p-6"
        aria-label="Loading profile"
        role="status"
      >
        <div className="h-64 rounded-xl bg-muted" />
        <div className="h-12 rounded bg-muted" />
        <div className="h-96 rounded-xl bg-muted" />
      </div>
    );
  if (query.isError || !query.data || query.data.id !== userId)
    return (
      <div className="p-6" role="alert">
        <ProfileCard title="Profile unavailable">
          <p className="mb-4 text-sm text-muted-foreground">We could not load your profile.</p>
          <Button onClick={() => void query.refetch()}>Retry</Button>
        </ProfileCard>
      </div>
    );
  const profile = query.data;
  const role = getWorkspaceRole(userId, workspace, member);
  const membershipRows = (compact = false) =>
    memberships.isPending ? (
      <p role="status" className="text-sm text-muted-foreground">
        Loading memberships…
      </p>
    ) : memberships.isError ? (
      <div role="alert">
        <p className="mb-2 text-sm">Memberships could not be loaded.</p>
        <Button variant="outline" onClick={() => void memberships.refetch()}>
          Retry
        </Button>
      </div>
    ) : !memberships.data?.length ? (
      <p className="text-sm text-muted-foreground">You have no active workspace memberships.</p>
    ) : (
      <ul className="divide-y divide-border">
        {(compact ? memberships.data.slice(0, 3) : memberships.data).map((item) => (
          <li key={item.id} className="py-3">
            <button
              onClick={() => switchWorkspace(item)}
              className="flex w-full items-center gap-3 rounded-lg text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            >
              <span className="rounded-lg bg-accent p-2 text-primary">
                <Building2 className="h-5 w-5" />
              </span>
              <span className="min-w-0 flex-1">
                <span className="block break-words text-sm font-medium">{item.workspace.name}</span>
                <span className="mt-1 block text-xs text-muted-foreground">
                  {item.workspace.id === workspace?.id ? 'Current workspace' : 'Active member'}
                  {item.workspace.ownerId === userId ? ' · You own this workspace' : ''}
                  {!compact && ` · Joined ${profileDate(item.joinedAt, profile.timezone)}`}
                </span>
              </span>
              <span className="rounded-full bg-accent px-2 py-1 text-xs capitalize text-primary">
                {item.role.toLowerCase()}
              </span>
              <ChevronRight className="h-4 w-4 shrink-0 text-muted-foreground" />
            </button>
          </li>
        ))}
      </ul>
    );
  return (
    <div className="mx-auto w-full max-w-[1600px] space-y-5">
      <section className="overflow-hidden rounded-xl border border-border bg-card shadow-sm">
        <div className="relative h-32 overflow-hidden bg-accent sm:h-40">
          <Image
            src="/landing/ultrasound-operator.webp"
            alt="Ultrasound collaboration in a clinical setting"
            fill
            sizes="(max-width: 768px) 100vw, 80vw"
            className="object-cover object-[center_40%]"
            priority
          />
          <div className="absolute inset-0 bg-gradient-to-r from-primary/25 to-transparent dark:from-background/50 dark:to-background/20" />
        </div>
        <div className="relative flex flex-col gap-4 px-5 pb-6 sm:flex-row sm:items-end sm:gap-7 sm:px-8">
          <div className="-mt-12 shrink-0 sm:-mt-14">
            <AvatarUploader compact />
          </div>
          <div className="min-w-0 flex-1 pt-2">
            <div className="flex flex-wrap items-center gap-3">
              <h1 className="break-words text-2xl font-bold tracking-tight sm:text-3xl">
                {profile.firstName} {profile.lastName}
              </h1>
              {profile.emailVerified && (
                <span className="inline-flex items-center gap-1 rounded-md bg-emerald-500/10 px-2 py-1 text-xs font-medium text-emerald-700 dark:text-emerald-400">
                  <Check className="h-3 w-3" />
                  Email verified
                </span>
              )}
            </div>
            <p className="mt-2 break-words text-sm text-muted-foreground">
              {role && <span className="capitalize">{role.toLowerCase()} · </span>}
              {workspace?.name || 'Personal account'}
            </p>
            <p className="mt-1 break-words text-sm text-muted-foreground">
              {[profile.professionalTitle, profile.profession, profile.specialty]
                .filter(Boolean)
                .join(' · ') || 'Add your professional details to introduce yourself.'}
            </p>
          </div>
        </div>
      </section>
      <Tabs.Root value={tab} onValueChange={(value) => navigate(value)} className="min-w-0">
        <div className="mb-5 max-w-full overflow-x-auto border-b border-border">
          <Tabs.List aria-label="Profile sections" className="flex w-max min-w-full gap-1">
            {tabs.map(([id, label, Icon]) => (
              <Tabs.Trigger
                key={id}
                value={id}
                className="flex shrink-0 items-center gap-2 border-b-2 border-transparent px-4 py-3 text-sm text-muted-foreground transition-colors hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring data-[state=active]:border-primary data-[state=active]:text-primary"
              >
                <Icon className="h-4 w-4" />
                {label}
              </Tabs.Trigger>
            ))}
          </Tabs.List>
        </div>
        <div className="grid min-w-0 items-start gap-5 xl:grid-cols-[minmax(0,1.5fr)_minmax(320px,1fr)]">
          <div className="min-w-0">
            <Tabs.Content value="personal">
              <ProfileDetails
                key={`${profile.id}-${params.get('edit')}`}
                profile={profile}
                initialEdit={params.get('edit') === 'true'}
                onEditDone={() => navigate('personal')}
              />
            </Tabs.Content>
            <Tabs.Content value="professional">
              <ProfileDetails profile={profile} professional />
            </Tabs.Content>
            <Tabs.Content value="workspaces">
              <ProfileCard title="Workspace Roles">
                <p className="mb-4 text-sm text-muted-foreground">
                  Your role is assigned separately in each workspace. Choose a workspace to open it.
                </p>
                {membershipRows()}
              </ProfileCard>
            </Tabs.Content>
            <Tabs.Content value="security">
              <ProfileSecurity profile={profile} />
            </Tabs.Content>
            <Tabs.Content value="notifications">
              <ProfilePreferences profile={profile} notifications />
            </Tabs.Content>
            <Tabs.Content value="preferences">
              <ProfilePreferences profile={profile} />
            </Tabs.Content>
          </div>
          <aside className="min-w-0 space-y-4">
            <ProfileCard title="Account Status">
              <dl className="space-y-4 text-sm">
                <div className="flex flex-wrap justify-between gap-2">
                  <dt className="flex items-center gap-2 text-muted-foreground">
                    <Mail className="h-4 w-4" />
                    Email
                  </dt>
                  <dd
                    className={
                      profile.emailVerified
                        ? 'text-emerald-700 dark:text-emerald-400'
                        : 'text-muted-foreground'
                    }
                  >
                    {profile.emailVerified ? 'Verified' : 'Not verified'}
                  </dd>
                </div>
                <div className="flex flex-wrap justify-between gap-2">
                  <dt className="flex items-center gap-2 text-muted-foreground">
                    <CalendarDays className="h-4 w-4" />
                    Account created
                  </dt>
                  <dd>{profileDate(profile.createdAt, profile.timezone)}</dd>
                </div>
                <div className="flex flex-wrap justify-between gap-2">
                  <dt className="text-muted-foreground">Sign-in method</dt>
                  <dd>{profile.hasPassword ? 'Password' : 'External provider'}</dd>
                </div>
                {profile.lastLoginAt && (
                  <div className="flex flex-wrap justify-between gap-2">
                    <dt className="text-muted-foreground">Last login</dt>
                    <dd>{profileDate(profile.lastLoginAt, profile.timezone)}</dd>
                  </div>
                )}
              </dl>
            </ProfileCard>
            <ProfileCard
              title="Workspace Memberships"
              action={
                <Button size="sm" variant="secondary" onClick={() => navigate('workspaces')}>
                  Manage
                </Button>
              }
            >
              {membershipRows(true)}
            </ProfileCard>
            <ProfileCard title="Quick Actions">
              <div className="grid gap-2 sm:grid-cols-2">
                {[
                  ['personal', 'Edit Profile', 'Update personal details', Pencil],
                  ['security', 'Change Password', 'Manage account security', LockKeyhole],
                  ['notifications', 'Notifications', 'Manage delivery preferences', Bell],
                  ['workspaces', 'Workspace Roles', 'View and open memberships', Building2],
                ].map(([id, label, description, Icon]) => {
                  const ActionIcon = Icon as typeof Pencil;
                  return (
                    <button
                      key={id as string}
                      onClick={() => navigate(id as string, id === 'personal')}
                      className="flex items-start gap-3 rounded-lg border border-border p-3 text-left transition-colors hover:bg-accent focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                    >
                      <ActionIcon className="mt-0.5 h-5 w-5 shrink-0 text-primary" />
                      <span>
                        <span className="block text-xs font-medium">{label as string}</span>
                        <span className="mt-1 block text-xs leading-relaxed text-muted-foreground">
                          {description as string}
                        </span>
                      </span>
                    </button>
                  );
                })}
              </div>
            </ProfileCard>
          </aside>
        </div>
      </Tabs.Root>
    </div>
  );
}
