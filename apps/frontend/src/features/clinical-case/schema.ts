import { z } from 'zod';

export const draftSchema = z.object({
  title: z.string().max(200),
  modality: z.enum(['ultrasound', 'x-ray', 'ct', 'mri', 'other']),
  priority: z.enum(['routine', 'urgent', 'critical']),
  patientReference: z.string().max(100),
  study: z.string().max(200),
  bodyRegion: z.enum([
    '',
    'abdomen',
    'pelvis',
    'chest',
    'head-neck',
    'spine',
    'upper-limb',
    'lower-limb',
    'other',
  ]),
  laterality: z.enum(['not-applicable', 'left', 'right', 'bilateral']),
  reason: z
    .enum(['expert-guidance', 'second-opinion', 'reporting-assistance', 'difficult-case'])
    .default('expert-guidance'),
  clinicalHistory: z.string().max(2000).default(''),
  clinicalQuestion: z.string().max(2000).default(''),
  relevantFindings: z.string().max(2000).default(''),
  attachmentNote: z.string().max(2000).default(''),
});

export type CaseValues = z.infer<typeof draftSchema>;

export const createCaseSchema = draftSchema.extend({
  title: z.string().trim().min(1, 'Enter a case title.').max(200),
  clinicalHistory: z.string().trim().min(1, 'Enter the clinical history.').max(2000),
});
