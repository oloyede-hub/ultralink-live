'use client';

import { ProfessionalForm } from '../forms/ProfessionalForm';

export function ProfessionalSection() {
  return (
    <div className="space-y-8">
      <div className="space-y-2">
        <h2 className="font-heading text-2xl font-semibold">Professional Information</h2>

        <p className="max-w-2xl text-muted-foreground">
          Help your colleagues identify you correctly across your workspace. This information
          appears on cases, reports, comments and invitations.
        </p>
      </div>

      <ProfessionalForm />
    </div>
  );
}
