'use client';
import { AvatarUploader } from '../avatar-uploader';
export function AvatarForm() {
  return (
    <div className="space-y-5">
      <div>
        <h3 className="font-medium">Upload a professional photo</h3>
        <p className="text-sm text-muted-foreground">
          Use a clear headshot. Save your photo before continuing.
        </p>
      </div>
      <AvatarUploader />
    </div>
  );
}
