import { IsEmail, IsNotEmpty } from 'class-validator';
import { IsValidPassword } from './is-valid-password.decorator';

export class LoginDto {
  @IsEmail()
  @IsNotEmpty()
  email!: string;

  @IsValidPassword()
  password!: string;
}
