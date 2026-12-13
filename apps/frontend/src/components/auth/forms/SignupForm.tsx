'use client';

import { AuthFooter } from '../layout/AuthFooter';
import { AuthHeader } from '../layout/AuthHeader';
import { PasswordInput } from '../inputs/PasswordInput';
import { FormField } from './FormField';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';

export function SignupForm(): React.JSX.Element {
  return (
    <div className="space-y-8 ">
      <AuthHeader title="Create an account" description="Create your account to get started." />

      <form className="space-y-6">
        <div className="grid gap-5 md:grid-cols-2">
          <FormField id="firstName" label="First Name" required>
            <Input id="firstName" placeholder="John" />
          </FormField>

          <FormField id="lastName" label="Last Name" required>
            <Input id="lastName" placeholder="Doe" />
          </FormField>
        </div>

        <FormField id="email" label="Email" required>
          <Input id="email" type="email" placeholder="you@example.com" />
        </FormField>

        <PasswordInput id="password" label="Password" placeholder="Create a password" />

        <PasswordInput
          id="confirmPassword"
          label="Confirm Password"
          placeholder="Confirm your password"
        />

        <Button type="submit" className="w-full">
          Create Account
        </Button>
      </form>

      <AuthFooter text="Already have an account?" linkText="Sign in" href="/login" />
    </div>
  );
}
