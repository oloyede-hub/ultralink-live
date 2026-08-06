'use client';

import { Mail } from 'lucide-react';
import Link from 'next/link';

import { AuthHeader } from '../layout/AuthHeader';
import { Button } from '@/components/ui/button';

export function VerifyEmailForm(): React.JSX.Element {
  return (
    <div className="space-y-8 text-center">
      <div className="mx-auto flex h-20 w-20 items-center justify-center rounded-full bg-primary/10">
        <Mail className="h-10 w-10 text-primary" />
      </div>

      <AuthHeader
        title="Verify your email"
        description="We've sent a verification link to your email address. Click the link in the email to activate your account."
      />

      <div className="space-y-3">
        <Button className="w-full">Resend Verification Email</Button>

        <Button variant="outline" className="w-full">
          I&apos;ve Verified My Email
        </Button>
      </div>

      <p className="text-sm text-muted-foreground">
        Wrong email?{' '}
        <Link href="/register" className="font-medium text-primary hover:underline">
          Create another account
        </Link>
      </p>

      <Link href="/login" className="block text-sm text-muted-foreground hover:text-foreground">
        Back to Sign In
      </Link>
    </div>
  );
}
