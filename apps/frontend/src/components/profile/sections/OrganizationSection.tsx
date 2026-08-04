'use client';

import { OrganizationForm } from '../forms/OrganizationForm';

export function OrganizationSection() {
  return (
    <div className="space-y-8">
      <div className="space-y-2">
        <h2 className="font-heading text-2xl font-semibold">Organization</h2>

        <p className="max-w-2xl text-muted-foreground">
          Tell your team where you work. This helps provide context when collaborating on clinical
          cases and reports.
        </p>
      </div>

      <OrganizationForm />
    </div>
  );
}
