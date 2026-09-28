import { LoginForm } from '@/components/auth/forms/LoginForm';
import { Suspense } from 'react';

export default function LoginFormPage() {
  return (
    <div className="mx-auto w-full max-w-md space-y-8">
      <Suspense fallback={null}>
        <LoginForm />
      </Suspense>
    </div>
  );
}
