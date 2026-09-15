import { Type } from 'class-transformer';
import { IsIn, IsInt, IsOptional, Max, Min } from 'class-validator';
export class CollaborationHubQuery {
  @IsIn(['active', 'upcoming', 'requests', 'recent'])
  section: 'active' | 'upcoming' | 'requests' | 'recent';
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(10000)
  page = 1;
}
