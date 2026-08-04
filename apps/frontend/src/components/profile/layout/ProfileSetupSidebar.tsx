'use client';

interface ProfileSetupProgressProps {
  currentStep: number;
  totalSteps: number;
}

export function ProfileSetupProgress({ currentStep, totalSteps }: ProfileSetupProgressProps) {
  const progress = (currentStep / totalSteps) * 100;

  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between">
        <p className="text-sm font-medium">
          Step {currentStep} of {totalSteps}
        </p>

        <p className="text-sm text-muted-foreground">{Math.round(progress)}%</p>
      </div>

      <div className="h-2 overflow-hidden rounded-full bg-muted">
        <div
          className="h-full rounded-full bg-primary transition-all duration-300"
          style={{
            width: `${progress}%`,
          }}
        />
      </div>
    </div>
  );
}
