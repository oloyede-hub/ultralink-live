'use client';

import { AuthFooter } from '../layout/AuthFooter';
import { AuthHeader } from '../layout/AuthHeader';
import { PasswordInput } from '../inputs/PasswordInput';
import { FormField } from './FormField';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import toast from 'react-hot-toast';
import { RegisterSchema, registerSchema } from '@/features/auth/schemas/register.schema';
import { useRegister } from '@/features/auth/hook/use-register';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { useState } from 'react';
import { useSearchParams } from 'next/navigation';
import { PASSWORD_REQUIREMENTS } from '@/features/auth/schemas/password.schema';

export function SignupForm(): React.JSX.Element {
  const { mutate: registerUser, isPending } = useRegister();
  const inviteToken = useSearchParams().get('invite');

  const [confirmPassword, setConfirmPassword] = useState<string>('');
  const {
    handleSubmit,
    register,
    formState: { errors },
  } = useForm<RegisterSchema>({
    resolver: zodResolver(registerSchema),
    defaultValues: {
      firstName: '',
      lastName: '',
      email: '',
      password: '',
    },
  });

  const onSubmit = (values: RegisterSchema): void => {
    if (values.password !== confirmPassword) {
      toast('Password mismatch!');
      return;
    }
    registerUser(values);
  };

  return (
    <div className="space-y-8 ">
      <AuthHeader title="Create an account" description="Create your account to get started." />

      <form className="space-y-6" onSubmit={handleSubmit(onSubmit)}>
        <div className="grid gap-5 md:grid-cols-2">
          <FormField id="firstName" label="First Name" required>
            <Input {...register('firstName')} id="firstName" placeholder="John" />
          </FormField>

          <FormField id="lastName" label="Last Name" required>
            <Input id="lastName" {...register('lastName')} placeholder="Doe" />
          </FormField>
        </div>

        <FormField id="email" label="Email" required>
          <Input id="email" type="email" {...register('email')} placeholder="you@example.com" />
        </FormField>

        <PasswordInput
          id="password"
          {...register('password')}
          label="Password"
          placeholder="Create a password"
          autoComplete="new-password"
          error={errors.password?.message}
          aria-invalid={!!errors.password}
          aria-describedby={
            errors.password ? 'password-requirements password-error' : 'password-requirements'
          }
        />

        <p id="password-requirements" className="text-sm text-muted-foreground">
          {PASSWORD_REQUIREMENTS}
        </p>

        <PasswordInput
          id="confirmPassword"
          autoComplete="new-password"
          label="Confirm Password"
          value={confirmPassword}
          onChange={(e) => setConfirmPassword(e.target.value)}
          placeholder="Confirm your password"
        />

        <Button type="submit" className="w-full">
          {isPending ? 'Registering...' : 'Create Account'}
        </Button>
      </form>

      <AuthFooter
        text="Already have an account?"
        linkText="Sign in"
        href={inviteToken ? `/login?invite=${encodeURIComponent(inviteToken)}` : '/login'}
      />
    </div>
  );
}
