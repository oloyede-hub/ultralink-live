import { Transform } from 'class-transformer';
import {
  IsIn,
  IsNotEmpty,
  IsOptional,
  IsString,
  IsUUID,
  MaxLength,
} from 'class-validator';

export class CreateLiveRequestDto {
  @IsUUID() clientRequestId!: string;
  @IsUUID() expertId!: string;
  @Transform(({ value }: { value: unknown }) =>
    typeof value === 'string' ? value.trim() : value,
  )
  @IsString()
  @IsNotEmpty()
  @MaxLength(100)
  expertise!: string;
  @IsIn(['guidance', 'second-opinion', 'reporting']) requestType!: string;
  @IsOptional() @IsString() @MaxLength(500) message?: string;
}
export class RespondLiveRequestDto {
  @IsIn(['accepted', 'declined']) status!: 'accepted' | 'declined';
}
export class SessionMessageDto {
  @Transform(({ value }: { value: unknown }) =>
    typeof value === 'string' ? value.trim() : value,
  )
  @IsString()
  @IsNotEmpty()
  @MaxLength(2000)
  content!: string;
}
