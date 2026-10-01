import { IsValidPassword } from './is-valid-password.decorator';
import { IsNotEmpty, IsString } from 'class-validator';

export class ResetPasswordDto {
  @IsString()
  @IsNotEmpty()
  token!: string;

  @IsValidPassword()
  newPassword!: string;
}
