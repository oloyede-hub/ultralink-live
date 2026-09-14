'use client';

import { caseReasons } from './case-options';
import { useWatch, type UseFormReturn } from 'react-hook-form';

import { Card } from '@/components/shared/Card/card';
import { IconContainer } from '@/components/shared/IconContainer/icon-container';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';

import type { CaseValues } from './create-case-form';

const clinicalHistoryLimit = 2000;

export function ClinicalContextStep({ form }: { form: UseFormReturn<CaseValues> }) {
  const {
    register,
    control,
    formState: { errors },
  } = form;
  const clinicalHistory = useWatch({ control, name: 'clinicalHistory', defaultValue: '' });

  return (
    <>
      <fieldset className="min-w-0 space-y-3">
        <legend className="text-sm font-medium">
          Why are you creating this case?{' '}
          <span aria-hidden="true" className="text-destructive">
            *
          </span>
        </legend>
        <div className="grid gap-3 sm:grid-cols-2">
          {caseReasons.map(({ value, label, description, icon: Icon }) => (
            <label key={value} className="relative cursor-pointer">
              <input
                type="radio"
                value={value}
                required
                className="peer sr-only"
                {...register('reason', { required: 'Select a reason for creating this case.' })}
              />
              <Card
                variant="outline"
                className="flex h-full items-center gap-3 p-4 transition-colors hover:bg-muted/50 peer-checked:border-primary peer-checked:bg-primary/5 peer-checked:ring-1 peer-checked:ring-primary peer-focus-visible:ring-2 peer-focus-visible:ring-ring peer-focus-visible:ring-offset-2 peer-focus-visible:ring-offset-background"
              >
                <IconContainer
                  variant="ghost"
                  size="md"
                  className="text-primary"
                  aria-hidden="true"
                >
                  <Icon />
                </IconContainer>
                <div className="min-w-0 space-y-1">
                  <span className="block text-sm font-semibold">{label}</span>
                  <span className="block text-sm leading-relaxed text-muted-foreground">
                    {description}
                  </span>
                </div>
              </Card>
            </label>
          ))}
        </div>
        {errors.reason && (
          <p role="alert" className="text-sm text-destructive">
            {errors.reason.message}
          </p>
        )}
      </fieldset>

      <div className="space-y-2.5">
        <Label htmlFor="clinical-history">
          Clinical history / description{' '}
          <span aria-hidden="true" className="text-destructive">
            *
          </span>
        </Label>
        <Textarea
          id="clinical-history"
          placeholder="Patient presented with right upper quadrant pain for 3 days. Previous ultrasound was inconclusive. Patient has elevated LFTs."
          rows={4}
          maxLength={clinicalHistoryLimit}
          required
          aria-invalid={Boolean(errors.clinicalHistory)}
          aria-describedby={
            errors.clinicalHistory
              ? 'clinical-history-limit clinical-history-error'
              : 'clinical-history-limit'
          }
          variant={errors.clinicalHistory ? 'destructive' : 'default'}
          {...register('clinicalHistory', {
            required: 'Enter the clinical history or a description of the case.',
            validate: (value) =>
              value.trim().length > 0 || 'Enter the clinical history or a description of the case.',
            maxLength: {
              value: clinicalHistoryLimit,
              message: 'Keep the clinical history within 2,000 characters.',
            },
          })}
        />
        <div className="flex items-start justify-between gap-3">
          {errors.clinicalHistory && (
            <p id="clinical-history-error" role="alert" className="text-sm text-destructive">
              {errors.clinicalHistory.message}
            </p>
          )}
          <p
            id="clinical-history-limit"
            className="ml-auto shrink-0 text-right text-xs tabular-nums text-muted-foreground"
          >
            <span className="sr-only">Clinical history characters: </span>
            {clinicalHistory.length}/{clinicalHistoryLimit}
          </p>
        </div>
      </div>

      <div className="space-y-2.5">
        <Label htmlFor="clinical-question">Clinical question</Label>
        <Textarea
          id="clinical-question"
          placeholder="Could this represent acute cholecystitis?"
          rows={2}
          maxLength={2000}
          className="min-h-20"
          {...register('clinicalQuestion')}
        />
      </div>

      <div className="space-y-2.5">
        <Label htmlFor="relevant-findings">
          Relevant findings <span className="font-normal text-muted-foreground">(optional)</span>
        </Label>
        <Textarea
          id="relevant-findings"
          placeholder="Gallbladder wall appears thickened with surrounding fluid."
          rows={3}
          maxLength={2000}
          {...register('relevantFindings')}
        />
      </div>
    </>
  );
}
