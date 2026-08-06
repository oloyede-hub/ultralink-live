'use client';

import { Controller, useFormContext } from 'react-hook-form';

import { Label } from '@/components/ui/label';
import { Switch } from '@/components/ui/switch';

import type { CompleteProfileSchema } from '@/features/profile/schema/complete-profile.schema';

export function PreferencesForm() {
  const { control } = useFormContext<CompleteProfileSchema>();

  return (
    <div className="space-y-6">
      <PreferenceItem
        title="Email Notifications"
        description="Receive important updates about cases, invitations and reports."
      >
        <Controller
          name="emailNotifications"
          control={control}
          render={({ field }) => <Switch checked={field.value} onCheckedChange={field.onChange} />}
        />
      </PreferenceItem>

      <PreferenceItem
        title="Desktop Notifications"
        description="Receive browser notifications while UltraLink is open."
      >
        <Controller
          name="desktopNotifications"
          control={control}
          render={({ field }) => <Switch checked={field.value} onCheckedChange={field.onChange} />}
        />
      </PreferenceItem>

      <PreferenceItem title="Dark Mode" description="Use the dark appearance throughout UltraLink.">
        <Controller
          name="darkMode"
          control={control}
          render={({ field }) => <Switch checked={field.value} onCheckedChange={field.onChange} />}
        />
      </PreferenceItem>
    </div>
  );
}

interface PreferenceItemProps {
  title: string;
  description: string;
  children: React.ReactNode;
}

function PreferenceItem({ title, description, children }: PreferenceItemProps) {
  return (
    <div className="surface-card flex items-start justify-between gap-6 card-padding">
      <div className="space-y-1">
        <Label className="text-base font-medium">{title}</Label>

        <p className="text-sm text-muted-foreground">{description}</p>
      </div>

      {children}
    </div>
  );
}
