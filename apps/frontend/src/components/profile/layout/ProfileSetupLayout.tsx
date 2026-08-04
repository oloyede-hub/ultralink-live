'use client';

import { ReactNode } from 'react';

import { ProfileSetupHeader } from './ProfileSetupHeader';
import { ProfileSetupSidebar } from './ProfileSetupProgress';
import { ProfileSetupProgress } from './ProfileSetupSidebar';

interface ProfileSetupLayoutProps {
  children: ReactNode;
  currentStep: number;
  totalSteps: number;
}

export function ProfileSetupLayout({ children, currentStep, totalSteps }: ProfileSetupLayoutProps) {
  return (
    <>
      <ProfileSetupHeader />

      <main className="page-container page-section">
        <div className="grid gap-8 lg:grid-cols-[280px_1fr]">
          <ProfileSetupSidebar currentStep={currentStep} />

          <section className="space-y-6">
            <ProfileSetupProgress currentStep={currentStep} totalSteps={totalSteps} />

            <div className="surface-card card-padding">{children}</div>
          </section>
        </div>
      </main>
    </>
  );
}
