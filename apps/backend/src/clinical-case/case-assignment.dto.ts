import { Type, Transform } from 'class-transformer';
import {
  ArrayMaxSize,
  ArrayMinSize,
  ArrayUnique,
  IsArray,
  IsIn,
  IsNotEmpty,
  IsOptional,
  IsString,
  IsUUID,
  MaxLength,
  ValidateNested,
} from 'class-validator';

export class CaseExpertDto {
  @IsUUID() expertId!: string;
  @IsIn(['expert-reviewer', 'consulting-expert']) role!: string;
  @IsOptional() @IsString() @MaxLength(500) message?: string;
}
export class AssignExpertsDto {
  @IsUUID() requestId!: string;
  @IsArray()
  @ArrayMinSize(1)
  @ArrayMaxSize(20)
  @ArrayUnique((entry: CaseExpertDto) => entry.expertId)
  @ValidateNested({ each: true })
  @Type(() => CaseExpertDto)
  experts!: CaseExpertDto[];
}
export class AssignmentResponseDto {
  @IsIn(['ACCEPTED', 'DECLINED']) status!: 'ACCEPTED' | 'DECLINED';
}
export class CaseMessageDto {
  @Transform(({ value }: { value: unknown }) =>
    typeof value === 'string' ? value.trim() : value,
  )
  @IsString()
  @IsNotEmpty()
  @MaxLength(2000)
  content!: string;
}
