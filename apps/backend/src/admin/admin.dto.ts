import { Type } from 'class-transformer';
import {
  IsIn,
  IsInt,
  IsISO8601,
  IsOptional,
  IsString,
  IsUUID,
  Max,
  MaxLength,
  Min,
  IsEnum,
} from 'class-validator';
import { BadRequestException } from '@nestjs/common';
import { AuditAction } from '../generated/prisma/enums';
export class AdminRangeQuery {
  @IsOptional() @IsIn(['7', '30', '90', 'custom']) range = '30';
  @IsOptional() @IsISO8601({ strict: true }) from?: string;
  @IsOptional() @IsISO8601({ strict: true }) to?: string;
}
export class AdminListQuery extends AdminRangeQuery {
  @IsOptional() @Type(() => Number) @IsInt() @Min(1) @Max(10000) page = 1;
  @IsOptional() @IsString() @MaxLength(100) search?: string;
  @IsOptional() @IsEnum(AuditAction) action?: AuditAction;
  @IsOptional() @IsUUID() workspaceId?: string;
  @IsOptional() @IsUUID() userId?: string;
}
export function adminRange(query: AdminRangeQuery, now = new Date()) {
  const today = new Date(
    Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate()),
  );
  let start: Date, end: Date;
  if (query.range === 'custom') {
    if (
      !query.from ||
      !query.to ||
      !/^\d{4}-\d{2}-\d{2}$/.test(query.from) ||
      !/^\d{4}-\d{2}-\d{2}$/.test(query.to)
    )
      throw new BadRequestException('Choose a start and end date.');
    start = new Date(query.from + 'T00:00:00Z');
    end = new Date(query.to + 'T00:00:00Z');
    if (
      !Number.isFinite(start.getTime()) ||
      !Number.isFinite(end.getTime()) ||
      start > end ||
      end > today ||
      (end.getTime() - start.getTime()) / 86400000 >= 366
    )
      throw new BadRequestException(
        'Choose a valid range of up to 366 days ending today or earlier.',
      );
    end = new Date(end.getTime() + 86400000);
  } else {
    end = new Date(today.getTime() + 86400000);
    start = new Date(end.getTime() - Number(query.range || '30') * 86400000);
  }
  return { start, end };
}
