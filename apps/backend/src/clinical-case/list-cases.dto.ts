import { Type } from 'class-transformer';
import {
  IsIn,
  IsDateString,
  IsInt,
  IsOptional,
  IsString,
  IsUUID,
  Matches,
  Max,
  MaxLength,
  Min,
} from 'class-validator';

export class ListCasesDto {
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(100000)
  page = 1;

  @IsOptional()
  @Type(() => Number)
  @IsIn([10, 20, 50])
  pageSize = 10;

  @IsOptional()
  @IsString()
  @MaxLength(200)
  search?: string;

  @IsOptional()
  @IsIn(['all', 'open', 'progress', 'review', 'closed', 'mine'])
  tab = 'all';

  @IsOptional()
  @IsIn(['ULTRASOUND', 'XRAY', 'CT', 'MRI', 'OTHER'])
  modality?: 'ULTRASOUND' | 'XRAY' | 'CT' | 'MRI' | 'OTHER';

  @IsOptional()
  @IsIn(['LOW', 'NORMAL', 'HIGH', 'EMERGENCY'])
  priority?: 'LOW' | 'NORMAL' | 'HIGH' | 'EMERGENCY';

  @IsOptional()
  @IsIn(['open', 'progress', 'review', 'closed'])
  status?: string;

  @IsOptional()
  @IsUUID()
  expertId?: string;

  @IsOptional()
  @Matches(/^\d{4}-\d{2}-\d{2}$/)
  @IsDateString({ strict: true })
  from?: string;

  @IsOptional()
  @Matches(/^\d{4}-\d{2}-\d{2}$/)
  @IsDateString({ strict: true })
  to?: string;

  @IsOptional()
  @IsIn(['asc', 'desc'])
  order: 'asc' | 'desc' = 'desc';
}

export class AssignCaseDto {
  @IsUUID()
  expertId: string;
}
