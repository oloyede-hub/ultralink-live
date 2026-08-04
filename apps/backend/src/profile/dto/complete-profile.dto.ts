import { IsOptional, IsString, MaxLength } from 'class-validator';

export class CompleteProfileDto {
  // ==========================
  // Professional
  // ==========================

  @IsOptional()
  @IsString()
  @MaxLength(100)
  professionalTitle?: string;

  @IsOptional()
  @IsString()
  @MaxLength(100)
  profession?: string;

  @IsOptional()
  @IsString()
  @MaxLength(100)
  specialty?: string;

  @IsOptional()
  @IsString()
  @MaxLength(100)
  licenseNumber?: string;

  // ==========================
  // Organization
  // ==========================

  @IsOptional()
  @IsString()
  @MaxLength(150)
  hospital?: string;

  @IsOptional()
  @IsString()
  @MaxLength(100)
  department?: string;

  @IsOptional()
  @IsString()
  @MaxLength(100)
  country?: string;

  @IsOptional()
  @IsString()
  @MaxLength(100)
  timezone?: string;

  // ==========================
  // Avatar
  // ==========================

  @IsOptional()
  @IsString()
  avatarUrl?: string;
}
