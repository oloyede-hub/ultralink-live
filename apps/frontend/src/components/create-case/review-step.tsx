'use client';

import Image from 'next/image';
import { CheckCircle2, FileText, Pencil, Scan } from 'lucide-react';

import { Card } from '@/components/shared/Card/card';
import { IconContainer } from '@/components/shared/IconContainer/icon-container';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';

import { bodyRegions, caseReasons, lateralities, modalities } from './case-options';
import type { CaseValues } from './create-case-form';
import type { CaseAttachment } from './use-case-attachments';

const priorityBadges = {
  routine: { label: 'Routine', variant: 'success' },
  urgent: { label: 'Urgent', variant: 'warning' },
  critical: { label: 'Critical', variant: 'destructive' },
} as const;

const nextSteps = [
  'The case will be created in your workspace',
  'You can assign an expert afterwards',
  'Workspace members can access the case',
  'You can schedule or request live collaboration',
];

function ReviewField({ label, value }: { label: string; value?: string }) {
  return (
    <div className="space-y-1">
      <dt className="text-sm text-muted-foreground">{label}</dt>
      <dd className="whitespace-pre-wrap break-words text-sm font-medium leading-relaxed">
        {value?.trim() || 'Not provided'}
      </dd>
    </div>
  );
}

interface ReviewStepProps {
  values: CaseValues;
  attachments: CaseAttachment[];
  onEdit?: () => void;
  showNextSteps?: boolean;
  showAttachments?: boolean;
}

export function ReviewStep({
  values,
  attachments,
  onEdit,
  showNextSteps = true,
  showAttachments = true,
}: ReviewStepProps) {
  const priority = priorityBadges[values.priority];

  return (
    <>
      <Card variant="outline">
        <div className="flex flex-wrap items-start gap-4 border-b border-border p-5">
          <IconContainer variant="secondary" size="lg" className="rounded-full" aria-hidden="true">
            <Scan />
          </IconContainer>
          <div className="min-w-0 flex-1 basis-48 space-y-2">
            <h4 className="break-words text-lg font-semibold leading-snug">
              {values.title.trim() || 'Untitled case'}
            </h4>
            <div className="flex flex-wrap gap-2">
              <Badge variant={priority.variant} className="uppercase">
                {priority.label}
              </Badge>
              <Badge
                variant="outline"
                className="border-primary/30 bg-primary/10 text-primary uppercase"
              >
                {modalities.find((option) => option.value === values.modality)?.label}
              </Badge>
            </div>
          </div>
          {onEdit && (
            <Button
              type="button"
              variant="outline"
              size="sm"
              leftIcon={<Pencil />}
              className="ml-auto text-primary"
              onClick={onEdit}
            >
              Edit details
            </Button>
          )}
        </div>

        <div className="grid divide-y divide-border md:grid-cols-[minmax(0,2fr)_minmax(0,3fr)] md:divide-x md:divide-y-0">
          <dl aria-label="Patient and examination details" className="min-w-0 space-y-5 p-5">
            <ReviewField label="Patient reference" value={values.patientReference} />
            <ReviewField label="Examination" value={values.study} />
            <ReviewField
              label="Body region"
              value={bodyRegions.find((option) => option.value === values.bodyRegion)?.label}
            />
            <ReviewField
              label="Laterality"
              value={lateralities.find((option) => option.value === values.laterality)?.label}
            />
          </dl>
          <dl aria-label="Clinical context" className="min-w-0 space-y-5 p-5">
            <ReviewField
              label="Reason for consultation"
              value={caseReasons.find((option) => option.value === values.reason)?.label}
            />
            <ReviewField label="Clinical history" value={values.clinicalHistory} />
            <ReviewField label="Clinical question" value={values.clinicalQuestion} />
            <ReviewField label="Relevant findings" value={values.relevantFindings} />
          </dl>
        </div>

        {showAttachments && (
          <section
            aria-labelledby="review-attachments-title"
            className="space-y-3 border-t border-border p-4 sm:p-5"
          >
            <h4 id="review-attachments-title" className="text-sm font-semibold">
              Attachments ({attachments.length})
            </h4>
            {attachments.length ? (
              <ul className="grid gap-3 sm:grid-cols-2">
                {attachments.map(({ id, file, url, kind }) => (
                  <li key={id}>
                    <Card variant="outline" className="flex h-full items-center gap-3 p-3">
                      {kind === 'image' ? (
                        <Image
                          src={url}
                          alt=""
                          width={72}
                          height={56}
                          unoptimized
                          className="h-14 w-18 shrink-0 rounded-lg bg-muted object-cover"
                        />
                      ) : (
                        <IconContainer
                          variant={kind === 'pdf' ? 'danger' : 'secondary'}
                          size="lg"
                          className="h-14 w-18"
                          aria-hidden="true"
                        >
                          <FileText />
                        </IconContainer>
                      )}
                      <div className="min-w-0 space-y-1">
                        <p className="break-all text-sm font-medium">{file.name}</p>
                        <p className="text-xs text-muted-foreground">
                          {file.size < 1024 * 1024
                            ? `${Math.max(1, Math.round(file.size / 1024))} KB`
                            : `${(file.size / (1024 * 1024)).toFixed(1)} MB`}
                        </p>
                      </div>
                    </Card>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="text-sm text-muted-foreground">No attachments added.</p>
            )}
            {values.attachmentNote.trim() && (
              <dl className="pt-2">
                <ReviewField label="Attachment note" value={values.attachmentNote} />
              </dl>
            )}
          </section>
        )}
      </Card>

      {showNextSteps && (
        <Card variant="medical" className="space-y-4 p-5">
          <h4 className="text-base font-semibold">What happens next?</h4>
          <ul className="grid gap-4 text-sm sm:grid-cols-2">
            {nextSteps.map((step) => (
              <li key={step} className="flex items-start gap-3">
                <CheckCircle2 aria-hidden="true" className="size-5 shrink-0 text-primary" />
                <span className="leading-relaxed">{step}</span>
              </li>
            ))}
          </ul>
        </Card>
      )}
    </>
  );
}
