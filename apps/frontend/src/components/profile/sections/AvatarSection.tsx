'use client';

import { AvatarForm } from '../forms/AvatarForm';

export function AvatarSection() {
  return (
    <div className="space-y-8">
      <div className="space-y-2">
        <h2 className="font-heading text-2xl font-semibold">Profile Photo</h2>

        <p className="max-w-2xl text-muted-foreground">
          Add a professional profile photo so colleagues can easily recognize you during
          collaboration, live sessions, and case discussions.
        </p>
      </div>

      <AvatarForm />
    </div>
  );
}
