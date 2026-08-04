'use client';

import { useState } from 'react';

import { ProfessionalSection } from '../sections/ProfessionalSection';
import { OrganizationSection } from '../sections/OrganizationSection';
import { AvatarSection } from '../sections/AvatarSection';
import { PreferencesSection } from '../sections/PreferencesSection';

import { ProfileSetupLayout } from '../layout/ProfileSetupLayout';
import { StepNavigation } from './StepNavigation';

const TOTAL_STEPS = 4;

const steps = [ProfessionalSection, OrganizationSection, AvatarSection, PreferencesSection];

export function ProfileStepper() {
  const [step, setStep] = useState(1);
  const CurrentStep = steps[step - 1];

  const next = () => setStep((previous) => Math.min(previous + 1, TOTAL_STEPS));

  const previous = () => setStep((previous) => Math.max(previous - 1, 1));

  return (
    <ProfileSetupLayout currentStep={step} totalSteps={TOTAL_STEPS}>
      <CurrentStep />

      <StepNavigation
        currentStep={step}
        totalSteps={TOTAL_STEPS}
        onNext={next}
        onPrevious={previous}
      />
    </ProfileSetupLayout>
  );
}
