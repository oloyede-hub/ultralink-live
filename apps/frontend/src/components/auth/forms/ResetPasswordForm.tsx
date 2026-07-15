'use client';

import { AuthHeader } from '../layout/AuthHeader';
import { PasswordInput } from '../inputs/PasswordInput';
import { Button } from '@/components/ui/button';

export function ResetPasswordForm(): React.JSX.Element {
  return (
    <div className="space-y-8">
      <AuthHeader title="Reset Password" description="Enter your new password below." />

      <form className="space-y-6">
        <PasswordInput id="password" label="New Password" placeholder="Enter your new password" />

        <PasswordInput
          id="confirmPassword"
          label="Confirm Password"
          placeholder="Confirm your new password"
        />

        <Button type="submit" className="w-full">
          Reset Password
        </Button>
      </form>
    </div>
  );
}
