'use client';

import * as React from 'react';
import Link from 'next/link';
import { ArrowLeft, Mail } from 'lucide-react';

import { AuthHeader } from '../layout/AuthHeader';
import { Button } from '@/components/ui/button';
import { FormField } from './FormField';
import { Input } from '@/components/ui/input';

export function ForgotPasswordForm(): React.JSX.Element {
  const [submitted, setSubmitted] = React.useState(false);

  if (submitted) {
    return (
      <div className="space-y-8 text-center">
        <div className="flex justify-center">
          <Mail className="h-12 w-12 text-primary" />
        </div>

        <AuthHeader
          title="Check your email"
          description="We've sent a password reset link to your email address."
        />

        <Button variant="outline" className="w-full">
          Resend Email
        </Button>

        <Link
          href="/login"
          className="inline-flex items-center gap-2 text-sm text-muted-foreground hover:text-foreground"
        >
          <ArrowLeft className="h-4 w-4" />
          Back to Sign In
        </Link>
      </div>
    );
  }

  return (
    <div className="space-y-8">
      <AuthHeader
        title="Forgot Password?"
        description="Enter your email address and we'll send you a password reset link."
      />

      <form
        className="space-y-6"
        onSubmit={(e) => {
          e.preventDefault();
          setSubmitted(true);
        }}
      >
        <FormField id="email" label="Email" required>
          <Input id="email" type="email" placeholder="you@example.com" />
        </FormField>

        <Button type="submit" className="w-full">
          Send Reset Link
        </Button>
      </form>

      <Link
        href="/login"
        className="inline-flex items-center gap-2 text-sm text-muted-foreground hover:text-foreground"
      >
        <ArrowLeft className="h-4 w-4" />
        Back to Sign In
      </Link>
    </div>
  );
}
