import { Check } from 'lucide-react';
import { cn } from '@/lib/utils';

export function AssignmentStepper({ step }: { step: number }) {
  return (
    <nav aria-label="Assignment progress" className="py-5">
      <ol className="flex">
        {['Select Experts', 'Set Role & Message', 'Review & Send'].map((label, index) => (
          <li
            key={label}
            aria-current={step === index ? 'step' : undefined}
            className="relative flex flex-1 flex-col items-center gap-2 text-center"
          >
            {index < 2 && (
              <span
                aria-hidden
                className={cn(
                  'absolute left-1/2 top-4 h-0.5 w-full bg-border',
                  step > index && 'bg-primary',
                )}
              />
            )}
            <span
              className={cn(
                'relative flex size-8 items-center justify-center rounded-full border-2 border-border bg-background text-sm font-semibold',
                step >= index && 'border-primary bg-primary text-primary-foreground',
              )}
            >
              {step > index ? <Check className="size-4" /> : index + 1}
            </span>
            <span
              className={cn(
                'text-xs text-muted-foreground',
                step === index && 'font-semibold text-foreground',
              )}
            >
              {label}
            </span>
          </li>
        ))}
      </ol>
    </nav>
  );
}
