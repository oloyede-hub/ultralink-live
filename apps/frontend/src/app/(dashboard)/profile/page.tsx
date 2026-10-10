import { Suspense } from 'react';
import { ProfilePage } from '@/components/profile/profile-page';
export default function Page() {
  return (
    <Suspense
      fallback={
        <div className="p-6" role="status">
          Loading profile…
        </div>
      }
    >
      <ProfilePage />
    </Suspense>
  );
}
