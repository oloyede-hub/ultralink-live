import { IsValidPassword } from './is-valid-password.decorator';
import { IsNotEmpty, IsString, MaxLength, MinLength } from 'class-validator';

export class ChangePasswordDto {
  @IsString()
  @IsNotEmpty()
  @MinLength(8)
  @MaxLength(72)
  currentPassword!: string;

  @IsValidPassword()
  newPassword!: string;
}
