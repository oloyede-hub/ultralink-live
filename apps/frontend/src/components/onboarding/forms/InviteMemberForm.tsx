'use client';

import { Controller, useForm, useWatch } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { Check, Shield, Stethoscope, ClipboardList } from 'lucide-react';

import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';

import type { InviteMemberDto } from '@/features/workspace/types';

import { inviteMemberSchema } from '@/features/workspace/invitemember.schema';
import { useInviteMember } from '@/features/workspace/hooks/useInviteMember';
import { useInviteeEmailSuggestions } from '@/features/workspace/hooks/useInviteeEmailSuggestions';
import { WORKSPACE_ROLE } from '@/constants/app';

interface InviteMemberFormProps {
  onSuccess?: () => void;
}

const roleOptions = [
  {
    value: WORKSPACE_ROLE.MANAGER,
    label: 'Admin',
    description: 'Manage members, cases, assignments, reports and workspace operations.',
    icon: Shield,
  },
  {
    value: WORKSPACE_ROLE.EXPERT,
    label: 'Expert',
    description: 'Review assigned studies, collaborate and create clinical reports.',
    icon: Stethoscope,
  },
  {
    value: WORKSPACE_ROLE.OPERATOR,
    label: 'Operator',
    description: 'Create cases, upload studies and manage the case workflow.',
    icon: ClipboardList,
  },
] as const;

export function InviteMemberForm({ onSuccess }: InviteMemberFormProps): React.JSX.Element {
  const {
    register,
    control,
    handleSubmit,
    formState: { errors },
  } = useForm<InviteMemberDto>({
    resolver: zodResolver(inviteMemberSchema),
    defaultValues: {
      email: '',
      role: undefined,
    },
  });

  const inviteMember = useInviteMember();
  const email = useWatch({ control, name: 'email' });
  const suggestions = useInviteeEmailSuggestions(email);

  const onSubmit = (data: InviteMemberDto) => {
    inviteMember.mutate(data, {
      onSuccess,
    });
  };

  return (
    <form onSubmit={handleSubmit(onSubmit)} className="space-y-7">
      {/* Email */}
      <div className="space-y-2">
        <label htmlFor="invitee-email" className="text-sm font-medium">
          Invitee Email
        </label>

        <Input
          id="invitee-email"
          type="email"
          placeholder="colleague@example.com"
          autoComplete="email"
          list="invitee-email-suggestions"
          aria-describedby="invitee-email-help"
          {...register('email')}
        />

        <datalist id="invitee-email-suggestions">
          {suggestions.data?.map(({ email }) => (
            <option key={email} value={email} />
          ))}
        </datalist>
        {/* <p id="invitee-email-help" className="text-sm text-muted-foreground" role="status">
          {suggestions.isError
            ? 'Suggestions are unavailable. You can still enter an email address.'
            : suggestions.data?.length === 0
              ? 'No matching users. You can still invite this email address.'
              : 'Type at least 2 characters to find an existing user, or enter a new email address.'}
        </p> */}

        {errors.email && <p className="text-sm text-destructive">{errors.email.message}</p>}
      </div>

      {/* Role */}
      <div className="space-y-3">
        <div>
          <p className="text-sm font-medium">Workspace Role</p>

          <p className="mt-1 text-sm text-muted-foreground">
            Select the level of access this member should have.
          </p>
        </div>

        <Controller
          name="role"
          control={control}
          render={({ field }) => (
            <div className="grid gap-3">
              {roleOptions.map((role) => {
                const Icon = role.icon;
                const selected = field.value === role.value;

                return (
                  <label
                    key={role.value}
                    className={`
                      group relative flex cursor-pointer items-start gap-4
                      rounded-xl border p-4
                      transition-all duration-200
                      ${
                        selected
                          ? 'border-primary bg-primary/5 shadow-sm'
                          : 'border-border bg-background hover:border-primary/40 hover:bg-muted/40'
                      }
                    `}
                  >
                    <input
                      type="radio"
                      name={field.name}
                      value={role.value}
                      checked={selected}
                      onChange={() => field.onChange(role.value)}
                      onBlur={field.onBlur}
                      ref={field.ref}
                      className="sr-only"
                    />

                    {/* Icon */}
                    <div
                      className={`
                        flex size-10 shrink-0 items-center justify-center
                        rounded-lg border
                        transition-colors
                        ${
                          selected
                            ? 'border-primary/20 bg-primary/10 text-primary'
                            : 'border-border bg-muted text-muted-foreground group-hover:text-foreground'
                        }
                      `}
                    >
                      <Icon className="size-5" />
                    </div>

                    {/* Content */}
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-2">
                        <span className="text-sm font-semibold">{role.label}</span>

                        {selected && (
                          <span className="flex size-5 items-center justify-center rounded-full bg-primary text-primary-foreground">
                            <Check className="size-3" />
                          </span>
                        )}
                      </div>

                      <p className="mt-1 text-sm leading-5 text-muted-foreground">
                        {role.description}
                      </p>
                    </div>
                  </label>
                );
              })}
            </div>
          )}
        />

        {errors.role && <p className="text-sm text-destructive">{errors.role.message}</p>}
      </div>

      {/* Submit */}
      <Button type="submit" className="w-full" loading={inviteMember.isPending}>
        Invite to Workspace
      </Button>
    </form>
  );
}
