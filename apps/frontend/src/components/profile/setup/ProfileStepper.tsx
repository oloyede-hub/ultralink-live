'use client';

import { useEffect, useState } from 'react';

import { FormProvider, useForm } from 'react-hook-form';

import { zodResolver } from '@hookform/resolvers/zod';

import {
  completeProfileSchema,
  CompleteProfileSchema,
} from '@/features/profile/schema/complete-profile.schema';

import { useCompleteProfile } from '@/features/profile/hooks/useCompleteProfile';

import { ProfileSetupLayout } from '../layout/ProfileSetupLayout';

import { ProfessionalSection } from '../sections/ProfessionalSection';
import { OrganizationSection } from '../sections/OrganizationSection';
import { AvatarSection } from '../sections/AvatarSection';
import { PreferencesSection } from '../sections/PreferencesSection';

import { StepNavigation } from './StepNavigation';
import { useUpdatePreferences } from '@/features/profile/hooks/useUpdatePreferences';
import { useRouter } from 'next/navigation';

const steps = [ProfessionalSection, OrganizationSection, AvatarSection, PreferencesSection];

export function ProfileStepper() {
  const router = useRouter();
  const [step, setStep] = useState(0);

  const CurrentStep = steps[step];

  const form = useForm<CompleteProfileSchema>({
    resolver: zodResolver(completeProfileSchema),

    defaultValues: {
      emailNotifications: true,
      desktopNotifications: true,
      darkMode: false,
    },
  });

  useEffect(() => {
    if (!form.getValues('timezone')) {
      const detectedTimezone = Intl.DateTimeFormat().resolvedOptions().timeZone;
      if (detectedTimezone) form.setValue('timezone', detectedTimezone);
    }
  }, [form]);

  const completeProfile = useCompleteProfile();

  const updatePreferences = useUpdatePreferences();

  const next = () => {
    setStep((value) => Math.min(value + 1, steps.length - 1));
  };

  const previous = () => {
    setStep((value) => Math.max(value - 1, 0));
  };

  const finish = form.handleSubmit(async (values) => {
    const { emailNotifications, desktopNotifications, darkMode, ...profile } = values;
    await completeProfile.mutateAsync(profile);
    await updatePreferences.mutateAsync({
      emailNotifications,
      desktopNotifications,
      darkMode,
    });
    console.log('CLICKED');
    // TODO
    router.replace('/dashboard');
  });

  return (
    <FormProvider {...form}>
      <ProfileSetupLayout currentStep={step + 1} totalSteps={steps.length}>
        <CurrentStep />

        <StepNavigation
          currentStep={step + 1}
          totalSteps={steps.length}
          isLoading={completeProfile.isPending || updatePreferences.isPending}
          onPrevious={previous}
          onNext={next}
          onComplete={finish}
        />
      </ProfileSetupLayout>
    </FormProvider>
  );
}
