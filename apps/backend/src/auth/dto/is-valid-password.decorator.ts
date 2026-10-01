import { applyDecorators } from '@nestjs/common';
import { IsString, Matches, MaxLength, MinLength } from 'class-validator';

export function IsValidPassword(): PropertyDecorator {
  return applyDecorators(
    IsString(),
    MinLength(8, { message: 'Password must be at least 8 characters' }),
    MaxLength(72, { message: 'Password must be at most 72 characters' }),
    Matches(/[A-Z]/, { message: 'Password must include an uppercase letter' }),
    Matches(/[a-z]/, { message: 'Password must include a lowercase letter' }),
    Matches(/[0-9]/, { message: 'Password must include a number' }),
    Matches(/[^a-zA-Z0-9\s]/, {
      message: 'Password must include a special character (for example, !@#$%)',
    }),
  );
}
