'use client';

import Link from 'next/link';

import { AuthFooter } from '../layout/AuthFooter';
import { AuthHeader } from '../layout/AuthHeader';
import { PasswordInput } from '../inputs/PasswordInput';
import { Divider } from '../social/Divider';
import { SocialLogin } from '../social/SocialLogin';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';

export function LoginForm(): React.JSX.Element {
  return (
    <div className="space-y-8">
      <AuthHeader title="Welcome back" description="Sign in to continue to your account." />

      <form className="space-y-6">
        <div className="space-y-5">
          <div className="space-y-2">
            <label htmlFor="email" className="text-sm font-medium">
              Email
            </label>

            <Input id="email" type="email" placeholder="you@example.com" />
          </div>

          <PasswordInput id="password" label="Password" placeholder="Enter your password" />
        </div>

        <div className="flex items-center justify-between">
          <label className="flex items-center gap-2 text-sm">
            <input type="checkbox" id="remeber" name="remember-me" value="yes" />
            <span>Remember me</span>
          </label>

          <Link
            href="/forgot-password"
            className="text-sm font-medium text-primary hover:underline"
          >
            Forgot password?
          </Link>
        </div>

        <Button type="submit" className="w-full">
          Sign In
        </Button>
      </form>

      <Divider />

      <SocialLogin />

      <AuthFooter text="Don't have an account?" linkText="Create account" href="/register" />
    </div>
  );
}
