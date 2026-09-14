'use client';

import { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { Controller, useForm } from 'react-hook-form';
import toast from 'react-hot-toast';
import {
  Activity,
  ArrowLeft,
  ArrowRight,
  CircleAlert,
  Clock3,
  MoveHorizontal,
  Save,
  Scan,
  Zap,
} from 'lucide-react';
import { useRouter } from 'next/navigation';
import { useQueryClient } from '@tanstack/react-query';
import { isAxiosError } from 'axios';
import { useAuthStore } from '@/features/auth/store/auth.store';
import { casesApi } from '@/features/clinical-case/cases.api';
import { draftSchema, createCaseSchema, type CaseValues } from '@/features/clinical-case/schema';
export type { CaseValues } from '@/features/clinical-case/schema';

import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from '@/components/shared/Card/card';
import { IconContainer } from '@/components/shared/IconContainer/icon-container';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { cn } from '@/lib/utils';

import { CaseStepper, type CaseStep } from './case-stepper';
import { ReviewStep } from './review-step';
import { bodyRegions, lateralities, modalities } from './case-options';
import { ClinicalContextStep } from './clinical-context-step';
import { AttachmentsStep } from './attachments-step';
import { useCaseAttachments } from './use-case-attachments';

const defaultValues: CaseValues = {
  title: '',
  modality: 'ultrasound',
  priority: 'routine',
  patientReference: '',
  study: '',
  bodyRegion: '',
  laterality: 'not-applicable',
  reason: 'expert-guidance',
  clinicalHistory: '',
  clinicalQuestion: '',
  relevantFindings: '',
  attachmentNote: '',
};

const priorities = [
  {
    value: 'routine',
    label: 'Routine',
    description: 'Standard review',
    icon: Clock3,
    variant: 'success',
    selectedClassName:
      'peer-checked:border-success peer-checked:bg-success/5 peer-checked:ring-1 peer-checked:ring-success',
  },
  {
    value: 'urgent',
    label: 'Urgent',
    description: 'Needs attention soon',
    icon: Zap,
    variant: 'warning',
    selectedClassName:
      'peer-checked:border-warning peer-checked:bg-warning/5 peer-checked:ring-1 peer-checked:ring-warning',
  },
  {
    value: 'critical',
    label: 'Critical',
    description: 'Immediate review',
    icon: CircleAlert,
    variant: 'danger',
    selectedClassName:
      'peer-checked:border-destructive peer-checked:bg-destructive/5 peer-checked:ring-1 peer-checked:ring-destructive',
  },
] as const;

const stepContent = {
  1: { title: 'Case Details', description: 'Tell us what kind of case this is.' },
  2: {
    title: 'Patient & Examination',
    description:
      'Enter relevant patient reference and examination details. Avoid entering full patient names unless required by your organisation.',
  },
  3: {
    title: 'Clinical Context',
    description: 'Provide clinical information to help experts understand the case.',
  },
  4: {
    title: 'Attachments',
    description: 'Upload images, reports or other relevant documents.',
  },
  5: {
    title: 'Review & Create',
    description: 'Check the information before creating this clinical case.',
  },
} as const;

export function CreateCaseForm({ draftKey }: { draftKey?: string }) {
  const [currentStep, setCurrentStep] = useState<CaseStep>(1);
  const caseAttachments = useCaseAttachments();
  const router = useRouter();
  const queryClient = useQueryClient();
  const workspaceId = useAuthStore((state) => state.currentWorkspace?.id);
  const requestId = useRef<string | null>(null);
  const headingRef = useRef<HTMLSpanElement>(null);
  const previousStep = useRef(currentStep);
  const form = useForm<CaseValues>({
    mode: 'onTouched',
    defaultValues: async () => {
      if (!draftKey) return defaultValues;

      try {
        const savedDraft = sessionStorage.getItem(draftKey);
        if (!savedDraft) return defaultValues;
        return draftSchema.parse(JSON.parse(savedDraft));
      } catch {
        toast.error('Unable to restore the saved draft. You can start a new case.');
        return defaultValues;
      }
    },
  });

  const {
    register,
    control,
    handleSubmit,
    getValues,
    formState: { errors, isLoading, isSubmitting },
  } = form;
  const activeStep = stepContent[currentStep];

  useEffect(() => {
    if (previousStep.current !== currentStep) {
      headingRef.current?.focus();
      previousStep.current = currentStep;
    }
  }, [currentStep]);

  async function submitStep(values: CaseValues) {
    if (currentStep < 5) {
      setCurrentStep((currentStep + 1) as CaseStep);
      return;
    }
    if (!workspaceId) return;
    const result = createCaseSchema.safeParse(values);
    if (!result.success) {
      const issue = result.error.issues[0];
      const field = issue.path[0] as keyof CaseValues;
      form.setError(field, { type: 'validate', message: issue.message });
      setCurrentStep(
        ['clinicalHistory', 'clinicalQuestion', 'reason', 'relevantFindings'].includes(field)
          ? 3
          : 1,
      );
      toast.error(issue.message);
      return;
    }

    requestId.current ??= crypto.randomUUID();
    try {
      const record = await casesApi.create(
        workspaceId,
        result.data,
        caseAttachments.attachments.map((attachment) => attachment.file),
        requestId.current,
      );
      queryClient.setQueryData(['clinical-case', workspaceId, record.id], record);
      await queryClient.invalidateQueries({ queryKey: ['clinical-cases', workspaceId] });
      if (draftKey) {
        try {
          sessionStorage.removeItem(draftKey);
        } catch {
          /* Creation succeeded even if browser storage is unavailable. */
        }
      }
      if (useAuthStore.getState().currentWorkspace?.id === workspaceId) {
        router.replace(`/dashboard/create-case/success/${record.id}`);
      } else {
        toast.success('The case was created in your previous workspace.');
      }
    } catch (error) {
      const message = isAxiosError<{ message?: string | string[] }>(error)
        ? error.response?.data.message
        : undefined;
      toast.error(
        Array.isArray(message)
          ? message.join(' ')
          : message || 'Unable to create the case. Your details are still here; please try again.',
      );
    }
  }

  function saveDraft() {
    if (!draftKey) return;

    try {
      sessionStorage.setItem(draftKey, JSON.stringify(getValues()));
      toast.success(
        caseAttachments.attachments.length
          ? 'Draft saved in this browser tab. Reselect attachments if you reload the page.'
          : 'Draft saved in this browser tab.',
      );
    } catch {
      toast.error('Unable to save your draft. Please try again.');
    }
  }

  return (
    <div className="space-y-8">
      <CaseStepper currentStep={currentStep} />

      <Card className="mx-auto max-w-4xl">
        <CardHeader className="p-5 sm:p-8">
          <div className="space-y-2">
            <CardTitle
              id="case-step-title"
              className="text-xl font-semibold outline-none sm:text-2xl"
            >
              <span ref={headingRef} tabIndex={-1} className="outline-none">
                {activeStep.title}
              </span>
            </CardTitle>
            <CardDescription id="case-step-description" className="max-w-3xl leading-relaxed">
              {activeStep.description}
            </CardDescription>
          </div>
        </CardHeader>

        <form
          aria-labelledby="case-step-title"
          aria-describedby="case-step-description"
          noValidate
          onSubmit={(event) => {
            void handleSubmit(submitStep)(event);
          }}
        >
          <CardContent className="px-5 pb-8 sm:px-8 sm:pb-12">
            <fieldset disabled={isLoading || isSubmitting} className="min-w-0 space-y-7">
              <legend className="sr-only">{activeStep.title}</legend>

              {currentStep === 1 ? (
                <>
                  <div className="space-y-2.5">
                    <Label htmlFor="case-title">
                      Case title{' '}
                      <span aria-hidden="true" className="text-destructive">
                        *
                      </span>
                    </Label>
                    <Input
                      id="case-title"
                      placeholder="Difficult abdominal ultrasound — RUQ pain"
                      maxLength={200}
                      required
                      aria-invalid={Boolean(errors.title)}
                      aria-describedby={
                        errors.title ? 'case-title-help case-title-error' : 'case-title-help'
                      }
                      variant={errors.title ? 'destructive' : 'default'}
                      {...register('title', {
                        required: 'Enter a case title.',
                        validate: (value) => value.trim().length > 0 || 'Enter a case title.',
                      })}
                    />
                    <p id="case-title-help" className="text-sm text-muted-foreground">
                      Enter a short, descriptive title for this case.
                    </p>
                    {errors.title && (
                      <p id="case-title-error" role="alert" className="text-sm text-destructive">
                        {errors.title.message}
                      </p>
                    )}
                  </div>

                  <div className="space-y-2.5">
                    <Label htmlFor="case-modality">
                      Modality{' '}
                      <span aria-hidden="true" className="text-destructive">
                        *
                      </span>
                    </Label>
                    <Controller
                      name="modality"
                      control={control}
                      render={({ field }) => (
                        <Select
                          name={field.name}
                          value={field.value ?? ''}
                          onValueChange={field.onChange}
                          required
                        >
                          <SelectTrigger
                            id="case-modality"
                            ref={field.ref}
                            onBlur={field.onBlur}
                            aria-required="true"
                          >
                            <span className="flex items-center gap-3">
                              <Scan aria-hidden="true" className="text-muted-foreground" />
                              <SelectValue placeholder="Select modality" />
                            </span>
                          </SelectTrigger>
                          <SelectContent>
                            {modalities.map((option) => (
                              <SelectItem key={option.value} value={option.value}>
                                {option.label}
                              </SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                      )}
                    />
                  </div>

                  <fieldset className="min-w-0 space-y-3">
                    <legend className="text-sm font-medium">
                      Priority{' '}
                      <span aria-hidden="true" className="text-destructive">
                        *
                      </span>
                    </legend>
                    <div className="grid gap-3 sm:grid-cols-3">
                      {priorities.map(
                        ({ value, label, description, icon: Icon, variant, selectedClassName }) => (
                          <label key={value} className="relative cursor-pointer">
                            <input
                              type="radio"
                              value={value}
                              required
                              className="peer sr-only"
                              {...register('priority')}
                            />
                            <Card
                              variant="outline"
                              className={cn(
                                'flex h-full items-start gap-3 p-4 transition-colors hover:bg-muted/50 peer-focus-visible:ring-2 peer-focus-visible:ring-ring peer-focus-visible:ring-offset-2 peer-focus-visible:ring-offset-background',
                                selectedClassName,
                              )}
                            >
                              <IconContainer
                                variant={variant}
                                size="sm"
                                className="rounded-full"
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
                        ),
                      )}
                    </div>
                  </fieldset>
                </>
              ) : currentStep === 2 ? (
                <>
                  <div className="space-y-2.5">
                    <Label htmlFor="patient-reference">Patient reference</Label>
                    <Input
                      id="patient-reference"
                      placeholder="MRN-20481"
                      maxLength={100}
                      aria-describedby="patient-reference-help"
                      {...register('patientReference')}
                    />
                    <p id="patient-reference-help" className="text-sm text-muted-foreground">
                      e.g. MRN-20481, CASE-8832, patient initials
                    </p>
                  </div>

                  <div className="space-y-2.5">
                    <Label htmlFor="examination-study">Examination / Study</Label>
                    <Input
                      id="examination-study"
                      placeholder="Abdominal ultrasound"
                      maxLength={200}
                      aria-describedby="examination-study-help"
                      {...register('study')}
                    />
                    <p id="examination-study-help" className="text-sm text-muted-foreground">
                      e.g. Abdominal ultrasound, Obstetric scan, etc.
                    </p>
                  </div>

                  <div className="grid gap-7 sm:grid-cols-2 sm:gap-5">
                    <div className="space-y-2.5">
                      <Label htmlFor="body-region">Body region</Label>
                      <Controller
                        name="bodyRegion"
                        control={control}
                        render={({ field }) => (
                          <Select
                            name={field.name}
                            value={field.value ?? ''}
                            onValueChange={field.onChange}
                          >
                            <SelectTrigger id="body-region" ref={field.ref} onBlur={field.onBlur}>
                              <span className="flex items-center gap-3">
                                <Activity aria-hidden="true" className="text-muted-foreground" />
                                <SelectValue placeholder="Select body region" />
                              </span>
                            </SelectTrigger>
                            <SelectContent>
                              {bodyRegions.map((option) => (
                                <SelectItem key={option.value} value={option.value}>
                                  {option.label}
                                </SelectItem>
                              ))}
                            </SelectContent>
                          </Select>
                        )}
                      />
                    </div>

                    <div className="space-y-2.5">
                      <Label htmlFor="laterality">Laterality</Label>
                      <Controller
                        name="laterality"
                        control={control}
                        render={({ field }) => (
                          <Select
                            name={field.name}
                            value={field.value ?? ''}
                            onValueChange={field.onChange}
                          >
                            <SelectTrigger id="laterality" ref={field.ref} onBlur={field.onBlur}>
                              <span className="flex items-center gap-3">
                                <MoveHorizontal
                                  aria-hidden="true"
                                  className="text-muted-foreground"
                                />
                                <SelectValue placeholder="Select laterality" />
                              </span>
                            </SelectTrigger>
                            <SelectContent>
                              {lateralities.map((option) => (
                                <SelectItem key={option.value} value={option.value}>
                                  {option.label}
                                </SelectItem>
                              ))}
                            </SelectContent>
                          </Select>
                        )}
                      />
                    </div>
                  </div>
                </>
              ) : currentStep === 3 ? (
                <ClinicalContextStep form={form} />
              ) : currentStep === 4 ? (
                <AttachmentsStep form={form} {...caseAttachments} />
              ) : (
                <ReviewStep
                  values={getValues()}
                  attachments={caseAttachments.attachments}
                  onEdit={() => setCurrentStep(1)}
                />
              )}
            </fieldset>
          </CardContent>

          <CardFooter className="flex-wrap border-t-0 px-5 pb-5 pt-4 sm:px-8 sm:pb-8">
            {currentStep === 1 ? (
              <Button asChild variant="outline">
                <Link href="/dashboard">Cancel</Link>
              </Button>
            ) : (
              <Button
                type="button"
                variant="outline"
                leftIcon={<ArrowLeft />}
                disabled={isSubmitting}
                onClick={() => setCurrentStep(Math.max(1, currentStep - 1) as CaseStep)}
              >
                Back
              </Button>
            )}

            <div className="ml-auto flex flex-wrap gap-3">
              {currentStep > 1 && (
                <Button
                  type="button"
                  variant="outline"
                  leftIcon={<Save />}
                  disabled={isLoading || isSubmitting || !draftKey}
                  onClick={saveDraft}
                >
                  Save draft
                </Button>
              )}
              <Button
                type="submit"
                rightIcon={currentStep === 5 ? undefined : <ArrowRight />}
                disabled={isLoading || isSubmitting || (currentStep === 5 && !workspaceId)}
                className="min-w-32"
              >
                {isSubmitting && currentStep === 5
                  ? 'Creating case...'
                  : currentStep === 5
                    ? 'Create Clinical Case'
                    : 'Continue'}
              </Button>
            </div>
          </CardFooter>
        </form>
      </Card>
    </div>
  );
}
