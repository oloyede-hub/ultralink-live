'use client';

import { useState } from 'react';

import { Label } from '@/components/ui/label';
import { Switch } from '@/components/ui/switch';

export function PreferencesForm() {
  const [emailNotifications, setEmailNotifications] = useState(true);

  const [desktopNotifications, setDesktopNotifications] = useState(true);

  const [darkMode, setDarkMode] = useState(false);

  return (
    <div className="space-y-6">
      <PreferenceItem
        title="Email Notifications"
        description="Receive important updates about cases, invitations and reports."
      >
        <Switch checked={emailNotifications} onCheckedChange={setEmailNotifications} />
      </PreferenceItem>

      <PreferenceItem
        title="Desktop Notifications"
        description="Receive browser notifications while UltraLink is open."
      >
        <Switch checked={desktopNotifications} onCheckedChange={setDesktopNotifications} />
      </PreferenceItem>

      <PreferenceItem title="Dark Mode" description="Use the dark appearance throughout UltraLink.">
        <Switch checked={darkMode} onCheckedChange={setDarkMode} />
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
    <div className="flex items-start justify-between gap-6 rounded-2xl border border-border bg-background p-5">
      <div className="space-y-1">
        <Label className="text-base font-medium">{title}</Label>

        <p className="text-sm text-muted-foreground">{description}</p>
      </div>

      {children}
    </div>
  );
}
