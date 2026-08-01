'use client';

import { Mail } from 'lucide-react';
import Link from 'next/link';

import { AuthHeader } from '../layout/AuthHeader';
import { Button } from '@/components/ui/button';
import { useEffect } from 'react';
import { useVerifyEmail } from '@/features/auth/hook/use-register';

export function VerifyEmail(): React.JSX.Element {
  const handleVerifyEmail = useVerifyEmail();
  useEffect(() => {
    handleVerifyEmail.mutate({
      token: new URLSearchParams(window.location.search).get('token') || '',
    });
  }, []);

  return (
    <div className="space-y-8 text-center">
      <div className="mx-auto flex h-20 w-20 items-center justify-center rounded-full bg-primary/10">
        <Mail className="h-10 w-10 text-primary" />
      </div>

      <AuthHeader
        title="Email Verified"
        description="You have successfully verified your email address. Go ahead and log in to your account to get started."
      />
      <Link href="/login" className="block text-sm text-primary hover:text-foreground">
        Back to Sign In
      </Link>
    </div>
  );
}
