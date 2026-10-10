'use client';
import { useState } from 'react';
import { useForm, type Resolver } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import type { z } from 'zod';
import { Pencil } from 'lucide-react';
import toast from 'react-hot-toast';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { useCompleteProfile } from '@/features/profile/hooks/useCompleteProfile';
import {
  personalProfileSchema,
  professionalProfileSchema,
} from '@/features/profile/schema/profile-edit.schema';
import type { Profile } from '@/features/profile/types';
import { AvatarUploader } from './avatar-uploader';

export function ProfileCard({
  title,
  children,
  action,
}: {
  title: string;
  children: React.ReactNode;
  action?: React.ReactNode;
}) {
  return (
    <section className="rounded-xl border border-border bg-card p-5 shadow-sm sm:p-6">
      <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
        <h2 className="text-lg font-semibold tracking-tight">{title}</h2>
        {action}
      </div>
      {children}
    </section>
  );
}
export function ProfileDetails({
  profile,
  professional = false,
  initialEdit = false,
  onEditDone,
}: {
  profile: Profile;
  professional?: boolean;
  initialEdit?: boolean;
  onEditDone?: () => void;
}) {
  const [editing, setEditing] = useState(initialEdit);
  return (
    <div className="space-y-4">
      <ProfileCard
        title={professional ? 'Professional Profile' : 'Personal Information'}
        action={
          !editing && (
            <Button variant="secondary" size="sm" onClick={() => setEditing(true)}>
              <Pencil className="h-4 w-4" />
              Edit
            </Button>
          )
        }
      >
        {editing ? (
          <DetailsForm
            profile={profile}
            professional={professional}
            done={() => {
              setEditing(false);
              onEditDone?.();
            }}
          />
        ) : (
          <dl className="grid min-w-0 gap-4 sm:grid-cols-2">
            {(professional
              ? [
                  ['Professional title', profile.professionalTitle],
                  ['Profession', profile.profession],
                  ['Specialisation', profile.specialty],
                  ['Years of experience', profile.yearsExperience?.toString()],
                  ['Registration number', profile.licenseNumber],
                  ['Registration authority', profile.registrationAuthority],
                  ['Country of practice', profile.country],
                  ['Hospital / organisation', profile.hospital],
                  ['Department', profile.department],
                  ['Biography', profile.bio],
                ]
              : [
                  ['Full name', `${profile.firstName} ${profile.lastName}`],
                  ['Email address', profile.email],
                  ['Phone number', profile.phoneNumber],
                  ['Professional title', profile.professionalTitle],
                  ['Location', profile.location],
                  ['Bio', profile.bio],
                ]
            ).map(([label, value]) => (
              <div
                key={label}
                className={`min-w-0 rounded-lg bg-muted/60 p-4 ${label === 'Bio' || label === 'Biography' ? 'sm:col-span-2' : ''}`}
              >
                <dt className="mb-2 text-xs font-medium text-muted-foreground">{label}</dt>
                <dd className="break-words whitespace-pre-wrap text-sm leading-relaxed">
                  {value || <span className="text-muted-foreground">Not provided</span>}
                </dd>
              </div>
            ))}
          </dl>
        )}
        {professional && (
          <p className="mt-5 text-xs leading-relaxed text-muted-foreground">
            Professional details are self-reported. Credential and identity verification are not
            currently available.
          </p>
        )}
      </ProfileCard>
      {!professional && (
        <ProfileCard title="Profile Picture">
          <AvatarUploader />
        </ProfileCard>
      )}
    </div>
  );
}

type DetailValues = z.infer<typeof personalProfileSchema> &
  Partial<z.infer<typeof professionalProfileSchema>>;
function DetailsForm({
  profile,
  professional,
  done,
}: {
  profile: Profile;
  professional: boolean;
  done: () => void;
}) {
  const schema = professional ? professionalProfileSchema : personalProfileSchema;
  const fields = professional
    ? {
        professionalTitle: 'Professional title',
        profession: 'Profession',
        specialty: 'Specialisation',
        yearsExperience: 'Years of experience',
        licenseNumber: 'Registration number',
        registrationAuthority: 'Registration authority',
        country: 'Country of practice',
        hospital: 'Hospital / organisation',
        department: 'Department',
        bio: 'Biography',
      }
    : {
        firstName: 'First name',
        lastName: 'Last name',
        phoneNumber: 'Phone number',
        professionalTitle: 'Professional title',
        location: 'Location',
        bio: 'Bio',
      };
  const defaults = Object.fromEntries(
    Object.keys(fields).map((key) => [key, profile[key as keyof Profile]?.toString() ?? '']),
  );
  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<DetailValues>({
    resolver: zodResolver(schema) as unknown as Resolver<DetailValues>,
    defaultValues: defaults,
  });
  const mutation = useCompleteProfile();
  return (
    <form
      onSubmit={handleSubmit(async (values) => {
        try {
          if (professional) {
            const parsed = professionalProfileSchema.parse(values);
            await mutation.mutateAsync({
              ...parsed,
              yearsExperience:
                parsed.yearsExperience === '' ? null : Number(parsed.yearsExperience),
            });
          } else await mutation.mutateAsync(personalProfileSchema.parse(values));
          toast.success('Profile saved');
          done();
        } catch {
          toast.error('Could not save your profile. Please try again.');
        }
      })}
      className="space-y-5"
    >
      <fieldset disabled={mutation.isPending} className="grid gap-4 sm:grid-cols-2">
        {Object.entries(fields).map(([key, label]) => {
          const field = key as keyof DetailValues;
          return (
            <div key={key} className={key === 'bio' ? 'sm:col-span-2' : ''}>
              <label htmlFor={`profile-${key}`} className="mb-2 block text-sm font-medium">
                {label}
              </label>
              {key === 'bio' ? (
                <Textarea
                  id={`profile-${key}`}
                  {...register(field)}
                  maxLength={500}
                  rows={4}
                  aria-invalid={Boolean(errors[field])}
                  aria-describedby={errors[field] ? `error-${key}` : undefined}
                />
              ) : (
                <Input
                  id={`profile-${key}`}
                  {...register(field)}
                  type={key === 'yearsExperience' ? 'number' : 'text'}
                  min={key === 'yearsExperience' ? 0 : undefined}
                  max={key === 'yearsExperience' ? 80 : undefined}
                  aria-invalid={Boolean(errors[field])}
                  aria-describedby={errors[field] ? `error-${key}` : undefined}
                />
              )}
              {errors[field] && (
                <p id={`error-${key}`} role="alert" className="mt-1 text-xs text-destructive">
                  {errors[field]?.message}
                </p>
              )}
            </div>
          );
        })}
      </fieldset>
      {!professional && (
        <p className="text-xs text-muted-foreground">
          Email: {profile.email}. Email changes require a separate verification workflow.
        </p>
      )}
      <div className="flex flex-wrap gap-2">
        <Button type="submit" disabled={mutation.isPending}>
          {mutation.isPending ? 'Saving…' : 'Save changes'}
        </Button>
        <Button type="button" variant="outline" disabled={mutation.isPending} onClick={done}>
          Cancel
        </Button>
      </div>
    </form>
  );
}
