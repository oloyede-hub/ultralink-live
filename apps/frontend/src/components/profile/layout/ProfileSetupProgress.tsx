'use client';

import { CheckCircle2 } from 'lucide-react';
import { cn } from '@/lib/utils';

interface ProfileSetupSidebarProps {
  currentStep: number;
}

const steps = ['Professional', 'Organization', 'Profile Photo', 'Preferences'];

export function ProfileSetupSidebar({ currentStep }: ProfileSetupSidebarProps) {
  return (
    <aside className="surface-card card-padding h-fit">
      <div className="space-y-6">
        <div>
          <h2 className="font-heading text-lg font-semibold">Setup Progress</h2>

          <p className="mt-1 text-sm text-muted-foreground">
            Complete your professional profile before entering your workspace.
          </p>
        </div>

        <div className="space-y-4">
          {steps.map((step, index) => {
            const stepNumber = index + 1;

            const completed = stepNumber < currentStep;
            const active = stepNumber === currentStep;

            return (
              <div key={step} className="flex items-center gap-3">
                <div
                  className={cn(
                    'flex-center h-9 w-9 rounded-full border text-sm font-semibold transition-colors',

                    completed && 'border-success bg-success text-success-foreground',

                    active && 'border-primary bg-primary text-primary-foreground',

                    !completed && !active && 'border-border bg-background text-muted-foreground',
                  )}
                >
                  {completed ? <CheckCircle2 className="h-4 w-4" /> : stepNumber}
                </div>

                <span
                  className={cn(
                    'text-sm',

                    active && 'font-semibold',

                    completed && 'text-foreground',

                    !completed && !active && 'text-muted-foreground',
                  )}
                >
                  {step}
                </span>
              </div>
            );
          })}
        </div>
      </div>
    </aside>
  );
}
