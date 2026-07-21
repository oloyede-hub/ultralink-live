import {
  BadRequestException,
  ConflictException,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';

import { AuthProvider, Role } from 'src/generated/prisma/enums';

import { UsersService } from 'src/users/users.service';
import { AuthAccountsService } from './auth-accounts.service';
import { PasswordService } from './password.service';

import { RegisterDto } from './dto/register.dto';
import { LoginDto } from './dto/login.dto';
import { RefreshTokenDto } from './dto/refresh-token.dto';
import { generateToken } from './utils/generate-token';
import { MailService } from 'src/mail/mail.service';
import { ChangePasswordDto } from './dto/change-password.dto';
import { ResetPasswordDto } from './dto/reset-password.dto';
import { ForgotPasswordDto } from './dto/forgot-password.dto';

@Injectable()
export class AuthService {
  constructor(
    private readonly usersService: UsersService,
    private readonly authAccountsService: AuthAccountsService,
    private readonly passwordService: PasswordService,
    private readonly jwtService: JwtService,
    private readonly mailService: MailService,
  ) {}

  // register service
  async register(registerDto: RegisterDto) {
    const { firstName, lastName, email, password } = registerDto;

    const normalizedEmail = email.trim().toLowerCase();

    const existingUser = await this.usersService.findByEmail(normalizedEmail);

    if (existingUser) {
      throw new ConflictException('Email already exists');
    }

    const user = await this.usersService.create({
      firstName,
      lastName,
      email: normalizedEmail,
    });

    const verificationToken = generateToken();

    const expiresAt = new Date(Date.now() + 1000 * 60 * 60 * 24);

    await this.usersService.updateEmailVerificationToken(
      user.id,
      verificationToken,
      expiresAt,
    );

    this.mailService.sendVerificationEmail(
      user.email,
      user.firstName,
      verificationToken,
    );

    const passwordHash = await this.passwordService.hash(password);

    await this.authAccountsService.createPasswordAccount(user.id, passwordHash);

    return this.generateTokens(user);
  }

  // login service
  async login(loginDto: LoginDto) {
    const { email, password } = loginDto;

    const normalizedEmail = email.trim().toLowerCase();

    const user = await this.usersService.findByEmailWithAuth(normalizedEmail);

    if (!user) {
      throw new UnauthorizedException('Invalid credentials');
    }

    const passwordAccount = user.authAccounts.find(
      (account) => account.provider === AuthProvider.PASSWORD,
    );
    if (!passwordAccount?.passwordHash) {
      throw new UnauthorizedException('Invalid credentials');
    }

    const passwordMatches = await this.passwordService.compare(
      password,
      passwordAccount.passwordHash,
    );

    if (!passwordMatches) {
      throw new UnauthorizedException('Invalid credentials');
    }

    return this.generateTokens(user);
  }
  // Refresh token service
  async refresh(refreshTokenDto: RefreshTokenDto) {
    const { refreshToken } = refreshTokenDto;

    let payload: { sub: string; role: Role | null } = {
      sub: '',
      role: null,
    };

    try {
      payload = await this.jwtService.verifyAsync(refreshToken);
    } catch {
      throw new UnauthorizedException('Invalid refresh token');
    }

    const authAccount =
      await this.authAccountsService.findPasswordAccountByUserId(payload.sub);

    if (!authAccount?.hashedRefreshToken) {
      throw new UnauthorizedException('Invalid refresh token');
    }

    const isValid = await this.passwordService.compareRefreshToken(
      refreshToken,
      authAccount.hashedRefreshToken,
    );

    if (!isValid) {
      throw new UnauthorizedException('Invalid refresh token');
    }

    return this.generateTokens({ id: payload.sub, role: payload.role });
  }
  // Logiut service
  async logout(userId: string) {
    await this.authAccountsService.updateRefreshToken(userId, null);

    return {
      message: 'Logged out successfully',
    };
  }
  // VerifyEmail service
  async verifyEmail(token: string) {
    const user = await this.usersService.findByEmailVerificationToken(token);

    if (!user) {
      throw new BadRequestException('Invalid verification token');
    }

    if (
      !user.emailVerificationExpiresAt ||
      user.emailVerificationExpiresAt < new Date()
    ) {
      throw new BadRequestException('Verification token has expired');
    }

    const updatedUser = await this.usersService.verifyEmail(user.id);
    console.log(updatedUser);
    return {
      message: 'Email verified successfully',
    };
  }
  // ChangePassword Service
  async changePassword(userId: string, changePasswordDto: ChangePasswordDto) {
    const { currentPassword, newPassword } = changePasswordDto;

    const user = await this.usersService.findByIdWithAuth(userId);

    if (!user) {
      throw new UnauthorizedException();
    }

    const passwordAccount = user.authAccounts.find(
      (account) => account.provider === AuthProvider.PASSWORD,
    );

    if (!passwordAccount?.passwordHash) {
      throw new UnauthorizedException();
    }

    const isPasswordValid = await this.passwordService.compare(
      currentPassword,
      passwordAccount.passwordHash,
    );

    if (!isPasswordValid) {
      throw new UnauthorizedException('Current password is incorrect');
    }

    const passwordHash = await this.passwordService.hash(newPassword);

    await this.authAccountsService.updatePasswordHash(userId, passwordHash);

    return {
      message: 'Password changed successfully',
    };
  }

  async forgotPassword(forgotPasswordDto: ForgotPasswordDto) {
    const normalizedEmail = forgotPasswordDto.email.trim().toLowerCase();

    const user = await this.usersService.findByEmailWithAuth(normalizedEmail);

    if (!user) {
      return {
        message:
          'If an account with that email exists, a password reset link has been sent.',
      };
    }

    const passwordAccount = user.authAccounts.find(
      (account) => account.provider === AuthProvider.PASSWORD,
    );

    if (!passwordAccount) {
      return {
        message:
          'If an account with that email exists, a password reset link has been sent.',
      };
    }

    const token = generateToken();

    const expiresAt = new Date(Date.now() + 1000 * 60 * 60);

    await this.authAccountsService.updatePasswordResetToken(
      user.id,
      token,
      expiresAt,
    );

    // We'll replace this with a real email provider later.
    console.log(
      `Reset link: http://localhost:3000/reset-password?token=${token}`,
    );

    return {
      message:
        'If an account with that email exists, a password reset link has been sent.',
    };
  }

  async resetPassword(resetPasswordDto: ResetPasswordDto) {
    const { token, newPassword } = resetPasswordDto;

    const authAccount =
      await this.authAccountsService.findByPasswordResetToken(token);

    if (!authAccount) {
      throw new UnauthorizedException('Invalid password reset token');
    }

    if (
      !authAccount.passwordResetExpiresAt ||
      authAccount.passwordResetExpiresAt < new Date()
    ) {
      throw new UnauthorizedException('Password reset token has expired');
    }

    const passwordHash = await this.passwordService.hash(newPassword);

    await this.authAccountsService.update(authAccount.id, {
      passwordHash,
      hashedRefreshToken: null,
      passwordResetToken: null,
      passwordResetExpiresAt: null,
    });

    return {
      message: 'Password has been reset successfully',
    };
  }

  // Private function to generate Token
  private async generateTokens(user: { id: string; role: Role | null }) {
    const payload = {
      sub: user.id,
      role: user.role,
    };

    const [accessToken, refreshToken] = await Promise.all([
      this.jwtService.signAsync(payload, {
        expiresIn: '15m',
      }),
      this.jwtService.signAsync(payload, {
        expiresIn: '7d',
      }),
    ]);

    const hashRefreshToken =
      await this.passwordService.hashRefreshToken(refreshToken);

    await this.authAccountsService.updateRefreshToken(
      user.id,
      hashRefreshToken,
    );

    return {
      accessToken,
      refreshToken,
      tokenType: 'Bearer',
    };
  }
}
