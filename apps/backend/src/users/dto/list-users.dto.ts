import { WorkspaceRole } from '../../generated/prisma/enums';
import {
  IsEnum,
  IsInt,
  MaxLength,
  IsOptional,
  IsString,
  Max,
  Min,
} from 'class-validator';
import { Type } from 'class-transformer';

export class ListUsersDto {
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(10000)
  page = 1;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(100)
  limit = 20;

  @IsOptional() @IsEnum(WorkspaceRole) membershipRole?: WorkspaceRole;

  @IsOptional()
  @MaxLength(100)
  @IsString()
  search?: string;
}
