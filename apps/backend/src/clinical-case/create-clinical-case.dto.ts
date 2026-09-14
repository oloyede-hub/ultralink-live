import { Transform } from 'class-transformer';
import {
  IsIn,
  IsNotEmpty,
  IsOptional,
  IsString,
  IsUUID,
  MaxLength,
} from 'class-validator';

const trim = ({ value }: { value: unknown }) =>
  typeof value === 'string' ? value.trim() : value;

export class CreateClinicalCaseDto {
  @IsUUID() requestId!: string;
  @Transform(trim) @IsString() @IsNotEmpty() @MaxLength(200) title!: string;
  @IsIn(['ultrasound', 'x-ray', 'ct', 'mri', 'other']) modality!: string;
  @IsIn(['routine', 'urgent', 'critical']) priority!: string;
  @IsOptional()
  @Transform(trim)
  @IsString()
  @MaxLength(100)
  patientReference?: string;
  @IsOptional() @Transform(trim) @IsString() @MaxLength(200) study?: string;
  @IsOptional()
  @IsIn([
    '',
    'abdomen',
    'pelvis',
    'chest',
    'head-neck',
    'spine',
    'upper-limb',
    'lower-limb',
    'other',
  ])
  bodyRegion?: string;
  @IsIn(['not-applicable', 'left', 'right', 'bilateral']) laterality!: string;
  @IsIn([
    'expert-guidance',
    'second-opinion',
    'reporting-assistance',
    'difficult-case',
  ])
  reason!: string;
  @Transform(trim)
  @IsString()
  @IsNotEmpty()
  @MaxLength(2000)
  clinicalHistory!: string;
  @IsOptional()
  @Transform(trim)
  @IsString()
  @MaxLength(2000)
  clinicalQuestion?: string;
  @IsOptional()
  @Transform(trim)
  @IsString()
  @MaxLength(2000)
  relevantFindings?: string;
  @IsOptional()
  @Transform(trim)
  @IsString()
  @MaxLength(2000)
  attachmentNote?: string;
}
