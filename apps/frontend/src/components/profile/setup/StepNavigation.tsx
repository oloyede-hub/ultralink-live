'use client';

import { ArrowLeft, ArrowRight, Check } from 'lucide-react';

import { Button } from '@/components/ui/button';

interface StepNavigationProps {
  currentStep: number;
  totalSteps: number;
  isLoading?: boolean;
  onPrevious: () => void;
  onNext: () => void;
  onComplete?: () => void;
}

export function StepNavigation({
  currentStep,
  totalSteps,
  isLoading = false,
  onPrevious,
  onNext,
  onComplete,
}: StepNavigationProps) {
  const isFirstStep = currentStep === 1;
  const isLastStep = currentStep === totalSteps;

  return (
    <div className="surface-card mt-8 flex items-center justify-between card-padding">
      <Button
        type="button"
        variant="outline"
        onClick={onPrevious}
        disabled={isFirstStep || isLoading}
      >
        <ArrowLeft className="mr-2 h-4 w-4" />
        Previous
      </Button>

      <p className="text-sm text-muted-foreground">
        Step {currentStep} of {totalSteps}
      </p>

      {isLastStep ? (
        <Button type="button" onClick={onComplete} disabled={isLoading}>
          <Check className="mr-2 h-4 w-4" />

          {isLoading ? 'Finishing...' : 'Finish Setup'}
        </Button>
      ) : (
        <Button type="button" onClick={onNext} disabled={isLoading}>
          Next
          <ArrowRight className="ml-2 h-4 w-4" />
        </Button>
      )}
    </div>
  );
}
