'use client';

import Link from 'next/link';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { AuthFooter } from '../layout/AuthFooter';
import { AuthHeader } from '../layout/AuthHeader';
import { PasswordInput } from '../inputs/PasswordInput';
import { Divider } from '../social/Divider';
import { SocialLogin } from '../social/SocialLogin';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { loginSchema, LoginSchema } from '@/features/auth/schemas/login.schema';
import { useLogin } from '@/features/auth/hook/use-login';
import { useSearchParams } from 'next/navigation';

export function LoginForm(): React.JSX.Element {
  const { mutate: login, isPending, error } = useLogin();
  const inviteToken = useSearchParams().get('invite');

  const errorMessage =
    error instanceof Error && 'response' in error
      ? ((error as { response?: { data?: { message?: string | string[] } } }).response?.data
          ?.message ?? 'Unable to sign in.')
      : error instanceof Error
        ? error.message
        : null;

  const form = useForm<LoginSchema>({
    resolver: zodResolver(loginSchema),

    defaultValues: {
      email: '',
      password: '',
    },
  });

  function onSubmit(values: LoginSchema) {
    login(values);
  }
  return (
    <div className="space-y-8">
      <AuthHeader title="Welcome back" description="Sign in to continue to your account." />

      <form method="post" onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
        <div className="space-y-5">
          <div className="space-y-2">
            <label htmlFor="email" className="text-sm font-medium">
              Email
            </label>

            <Input
              id="email"
              type="email"
              placeholder="you@example.com"
              {...form.register('email')}
            />
            {form.formState.errors.email && (
              <p className="text-sm text-destructive">{form.formState.errors.email.message}</p>
            )}
          </div>

          <PasswordInput
            id="password"
            label="Password"
            placeholder="Enter your password"
            autoComplete="current-password"
            aria-invalid={!!form.formState.errors.password}
            aria-describedby={form.formState.errors.password ? 'password-error' : undefined}
            {...form.register('password')}
          />
          {form.formState.errors.password && (
            <p id="password-error" role="alert" className="text-sm text-destructive">
              {form.formState.errors.password.message}
            </p>
          )}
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

        <Button type="submit" className="w-full" disabled={isPending}>
          {isPending ? 'Loading...' : 'Sign In'}
        </Button>
        {errorMessage && (
          <p role="alert" className="text-sm text-destructive">
            {Array.isArray(errorMessage) ? errorMessage.join(', ') : errorMessage}
          </p>
        )}
      </form>

      <Divider />

      <SocialLogin />

      <AuthFooter
        text="Don't have an account?"
        linkText="Create account"
        href={inviteToken ? `/register?invite=${encodeURIComponent(inviteToken)}` : '/register'}
      />
    </div>
  );
}
