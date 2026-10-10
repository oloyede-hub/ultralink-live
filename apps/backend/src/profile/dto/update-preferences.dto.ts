import { IsBoolean, IsString, MaxLength, ValidateIf } from 'class-validator';
import { Transform } from 'class-transformer';

export class UpdatePreferencesDto {
  @ValidateIf((_object, value: unknown) => value !== undefined)
  @IsString()
  @MaxLength(100)
  timezone?: string;
  @ValidateIf((_object, value: unknown) => value !== undefined)
  @Transform(
    ({ obj, key }: { obj: Record<string, unknown>; key: string }) => obj[key],
  )
  @IsBoolean()
  emailNotifications?: boolean;

  @ValidateIf((_object, value: unknown) => value !== undefined)
  @Transform(
    ({ obj, key }: { obj: Record<string, unknown>; key: string }) => obj[key],
  )
  @IsBoolean()
  desktopNotifications?: boolean;

  @ValidateIf((_object, value: unknown) => value !== undefined)
  @Transform(
    ({ obj, key }: { obj: Record<string, unknown>; key: string }) => obj[key],
  )
  @IsBoolean()
  darkMode?: boolean;
}
