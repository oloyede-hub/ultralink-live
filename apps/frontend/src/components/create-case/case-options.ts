import { CircleHelp, FileText, Search, UserRound } from 'lucide-react';

export const modalities = [
  { value: 'ultrasound', label: 'Ultrasound' },
  { value: 'x-ray', label: 'X-ray' },
  { value: 'ct', label: 'CT' },
  { value: 'mri', label: 'MRI' },
  { value: 'other', label: 'Other' },
];

export const bodyRegions = [
  { value: 'abdomen', label: 'Abdomen' },
  { value: 'pelvis', label: 'Pelvis' },
  { value: 'chest', label: 'Chest' },
  { value: 'head-neck', label: 'Head & neck' },
  { value: 'spine', label: 'Spine' },
  { value: 'upper-limb', label: 'Upper limb' },
  { value: 'lower-limb', label: 'Lower limb' },
  { value: 'other', label: 'Other' },
];

export const lateralities = [
  { value: 'not-applicable', label: 'Not applicable' },
  { value: 'left', label: 'Left' },
  { value: 'right', label: 'Right' },
  { value: 'bilateral', label: 'Bilateral' },
];

export const caseReasons = [
  {
    value: 'expert-guidance',
    label: 'Expert guidance',
    description: 'Help during procedure',
    icon: UserRound,
  },
  {
    value: 'second-opinion',
    label: 'Second opinion',
    description: 'Review findings/images',
    icon: Search,
  },
  {
    value: 'reporting-assistance',
    label: 'Reporting assistance',
    description: 'Need expert reporting',
    icon: FileText,
  },
  {
    value: 'difficult-case',
    label: 'Difficult case',
    description: 'Unsure about findings',
    icon: CircleHelp,
  },
] as const;
