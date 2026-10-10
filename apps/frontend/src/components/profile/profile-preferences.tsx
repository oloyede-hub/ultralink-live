'use client';
import { useState } from 'react';
import toast from 'react-hot-toast';
import { Button } from '@/components/ui/button';
import { Switch } from '@/components/ui/switch';
import { TimezoneCombobox } from '@/components/ui/timezone-combobox';
import { useUpdatePreferences } from '@/features/profile/hooks/useUpdatePreferences';
import type { Profile, UpdatePreferencesPayload } from '@/features/profile/types';
import { ProfileCard } from './profile-details';

export function ProfilePreferences({
  profile,
  notifications = false,
}: {
  profile: Profile;
  notifications?: boolean;
}) {
  const update = useUpdatePreferences();
  const [permission, setPermission] = useState(() =>
    typeof window !== 'undefined' && typeof window.Notification !== 'undefined'
      ? window.Notification.permission
      : 'unavailable',
  );
  const [timezone, setTimezone] = useState(
    profile.timezone || Intl.DateTimeFormat().resolvedOptions().timeZone,
  );
  const save = async (payload: UpdatePreferencesPayload) => {
    try {
      await update.mutateAsync(payload);
      toast.success('Preferences saved');
    } catch {
      toast.error('Could not save preferences');
    }
  };
  const desktop = async (enabled: boolean) => {
    if (enabled) {
      if (typeof window.Notification === 'undefined') {
        toast.error('Browser notifications are unavailable on this device');
        return;
      }
      const permission = await window.Notification.requestPermission();
      setPermission(permission);
      if (permission !== 'granted') {
        toast.error('Allow notifications in your browser settings to enable alerts');
        return;
      }
    }
    await save({ desktopNotifications: enabled });
  };
  return (
    <ProfileCard title={notifications ? 'Notification Preferences' : 'Preferences'}>
      {notifications ? (
        <div className="space-y-6">
          <PreferenceSwitch
            id="invitation-email"
            label="Workspace invitation emails"
            description="Receive workspace invitations by email. Account security emails remain enabled."
            checked={profile.emailNotifications}
            disabled={update.isPending}
            onChange={(checked) => void save({ emailNotifications: checked })}
          />
          <PreferenceSwitch
            id="browser-alerts"
            label="Browser notifications"
            description="Receive a private, generic alert when a new notification arrives while this app is in a background tab."
            checked={profile.desktopNotifications}
            disabled={update.isPending}
            onChange={(checked) => void desktop(checked)}
          />
          {profile.desktopNotifications && permission !== 'granted' && (
            <div className="space-y-2">
              <p className="text-xs text-muted-foreground">
                {permission === 'unavailable'
                  ? 'This browser does not support desktop notifications.'
                  : permission === 'denied'
                    ? 'Notifications are blocked in your browser settings.'
                    : 'Allow this browser to display notifications.'}
              </p>
              {permission !== 'unavailable' && (
                <Button
                  variant="outline"
                  disabled={update.isPending}
                  onClick={() => void desktop(true)}
                >
                  Allow browser notifications
                </Button>
              )}
            </div>
          )}
          <p className="text-xs leading-relaxed text-muted-foreground">
            Browser permission is also required. Your in-app notification inbox continues to receive
            updates. Granular reminder and clinical email subscriptions are not currently supported.
          </p>
        </div>
      ) : (
        <div className="space-y-6">
          <PreferenceSwitch
            id="profile-dark-mode"
            label="Dark mode"
            description="Use the shared dark theme across marketing, dashboards and collaboration components."
            checked={profile.darkMode}
            disabled={update.isPending}
            onChange={(checked) => void save({ darkMode: checked })}
          />
          <div className="space-y-3">
            <p className="text-sm font-medium">Timezone</p>
            <p className="text-sm text-muted-foreground">
              Used for consultation schedules and account timestamps.
            </p>
            <TimezoneCombobox value={timezone} onValueChange={setTimezone} />
            <Button
              disabled={update.isPending || timezone === profile.timezone}
              onClick={() => void save({ timezone })}
            >
              {update.isPending ? 'Saving…' : 'Save timezone'}
            </Button>
          </div>
        </div>
      )}
    </ProfileCard>
  );
}
function PreferenceSwitch({
  id,
  label,
  description,
  checked,
  disabled,
  onChange,
}: {
  id: string;
  label: string;
  description: string;
  checked: boolean;
  disabled: boolean;
  onChange: (checked: boolean) => void;
}) {
  return (
    <div className="flex items-start justify-between gap-4">
      <div>
        <label htmlFor={id} className="text-sm font-medium">
          {label}
        </label>
        <p className="mt-1 max-w-md text-sm leading-relaxed text-muted-foreground">{description}</p>
      </div>
      <Switch
        id={id}
        checked={checked}
        disabled={disabled}
        onCheckedChange={onChange}
        className="shrink-0"
      />
    </div>
  );
}
