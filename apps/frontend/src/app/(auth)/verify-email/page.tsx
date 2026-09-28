import { VerifyEmailForm } from '@/components/auth/forms/VerifyEmailForm';
import { Suspense } from 'react';

export default function VerifyEmailPage() {
  return (
    <div className="mx-auto w-full max-w-md space-y-8">
      <Suspense fallback={null}>
        <VerifyEmailForm />
      </Suspense>
    </div>
  );
}
