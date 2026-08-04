'use client';

import { PreferencesForm } from '../forms/PreferencesForm';

export function PreferencesSection() {
  return (
    <div className="space-y-8">
      <div className="space-y-2">
        <h2 className="font-heading text-2xl font-semibold">Preferences</h2>

        <p className="max-w-2xl text-muted-foreground">
          Configure a few personal preferences. You can always change these later from your account
          settings.
        </p>
      </div>

      <PreferencesForm />
    </div>
  );
}
