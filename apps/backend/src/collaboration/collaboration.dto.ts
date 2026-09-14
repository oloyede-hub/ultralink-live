import {
  IsDateString,
  IsIn,
  IsOptional,
  IsString,
  IsUUID,
  Matches,
  MaxLength,
} from 'class-validator';
export class ScheduleCollaborationDto {
  @IsUUID() clientRequestId!: string;
  @IsUUID() expertId!: string;
  @IsDateString({ strict: true }) startsAt!: string;
  @IsOptional() @IsString() @MaxLength(500) message?: string;
}
export class CollaborationSlotsDto {
  @IsUUID() expertId!: string;
  @Matches(/^\d{4}-\d{2}-\d{2}$/) date!: string;
}
export class CollaborationResponseDto {
  @IsIn(['accepted', 'declined']) status!: 'accepted' | 'declined';
}
