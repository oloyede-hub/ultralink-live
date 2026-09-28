import { SignupForm } from '@/components/auth';
import { Suspense } from 'react';

export default function SignupPage() {
  return (
    <div className="mx-auto w-full max-w-md space-y-8">
      <Suspense fallback={null}>
        <SignupForm />
      </Suspense>
    </div>
  );
}
