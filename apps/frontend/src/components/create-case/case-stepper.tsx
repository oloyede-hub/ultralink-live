import { cn } from '@/lib/utils';

const caseSteps = ['Case Details', 'Patient & Exam', 'Clinical Context', 'Attachments', 'Review'];

export type CaseStep = 1 | 2 | 3 | 4 | 5;

export function CaseStepper({ currentStep }: { currentStep: CaseStep }) {
  return (
    <nav aria-label="Case creation progress" className="py-2 sm:py-4">
      <div className="relative">
        <div
          aria-hidden="true"
          className="absolute inset-x-[10%] top-5 h-0.5 -translate-y-1/2 bg-border sm:top-7"
        />
        <ol className="relative grid grid-cols-5">
          {caseSteps.map((label, index) => {
            const step = index + 1;
            const isCurrent = step === currentStep;

            return (
              <li
                key={label}
                aria-current={isCurrent ? 'step' : undefined}
                className="relative flex min-w-0 flex-col items-center gap-3 text-center"
              >
                {isCurrent && (
                  <span
                    aria-hidden="true"
                    className={cn(
                      'absolute top-5 h-0.5 -translate-y-1/2 bg-primary/60 sm:top-7',
                      index === 0
                        ? 'left-1/2 right-0'
                        : index === caseSteps.length - 1
                          ? 'left-0 right-1/2'
                          : 'inset-x-0',
                    )}
                  />
                )}
                <span
                  aria-hidden="true"
                  className={cn(
                    'relative flex size-10 shrink-0 items-center justify-center rounded-full border-2 text-lg font-semibold ring-4 ring-background sm:size-14 sm:text-2xl',
                    isCurrent
                      ? 'scale-110 border-primary bg-primary text-primary-foreground'
                      : 'border-border bg-muted text-muted-foreground',
                  )}
                >
                  {step}
                </span>
                <span className="sr-only">Step {step}: </span>
                <span
                  className={cn(
                    'px-1 text-xs font-medium sm:text-sm lg:text-base',
                    isCurrent ? 'font-semibold text-foreground' : 'text-muted-foreground',
                  )}
                >
                  {label}
                </span>
              </li>
            );
          })}
        </ol>
      </div>
    </nav>
  );
}
