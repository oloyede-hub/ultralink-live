/* eslint-disable @typescript-eslint/no-unsafe-argument */
/* eslint-disable @typescript-eslint/no-unsafe-assignment */
/* eslint-disable @typescript-eslint/no-unsafe-member-access */
import {
  BadRequestException,
  ConflictException,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';

import { AuditAction, AuthProvider, Role } from 'src/generated/prisma/enums';

import { UsersService } from 'src/users/users.service';
import { AuthAccountsService } from './auth-accounts.service';
import { PasswordService } from './password.service';

import { RegisterDto } from './dto/register.dto';
import { LoginDto } from './dto/login.dto';
import { generateToken } from './utils/generate-token';
import { MailService } from 'src/mail/mail.service';
import { ChangePasswordDto } from './dto/change-password.dto';
import { ResetPasswordDto } from './dto/reset-password.dto';
import { ForgotPasswordDto } from './dto/forgot-password.dto';
import { GoogleUserDto } from './dto/google-user.dto';
import { TokenService } from './services/token.service';
import { SessionsService } from 'src/sessions/sessions.service';
import { JwtPayload } from './types/jwt-payload.type';
import {
  ACCOUNT_LOCK_DURATION,
  MAX_LOGIN_ATTEMPTS,
} from './constants/auth.constants';
import { AuditService } from 'src/audit/audit.service';

@Injectable()
export class AuthService {
  constructor(
    private readonly usersService: UsersService,
    private readonly authAccountsService: AuthAccountsService,
    private readonly passwordService: PasswordService,
    private readonly tokenService: TokenService,
    private readonly sessionsService: SessionsService,
    private readonly mailService: MailService,
    private readonly auditService: AuditService,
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

    await this.mailService.sendVerifyEmail(
      user.email,
      user.firstName,
      `${process.env.FRONTEND_URL}/verify?token=${verificationToken}${registerDto.inviteToken ? `&invite=${encodeURIComponent(registerDto.inviteToken)}` : ''}`,
    );

    const passwordHash = await this.passwordService.hash(password);

    await this.authAccountsService.createPasswordAccount(user.id, passwordHash);

    const tokens = this.createSessionAndTokens(user);
    return { user, tokens };
  }

  // login service
  async login(loginDto: LoginDto) {
    const { email, password } = loginDto;

    const normalizedEmail = email.trim().toLowerCase();

    const user = await this.usersService.findByEmailWithAuth(normalizedEmail);

    if (!user) {
      throw new UnauthorizedException('Invalid credentials');
    }

    if (user.deletedAt) {
      throw new UnauthorizedException('This account has been deactivated.');
    }

    if (user.emailVerified === false) {
      throw new UnauthorizedException('Please verify your email address.');
    }

    const passwordAccount = user.authAccounts.find(
      (account) => account.provider === AuthProvider.PASSWORD,
    );
    if (!passwordAccount?.passwordHash) {
      throw new UnauthorizedException('Invalid credentials');
    }
    if (
      passwordAccount.lockedUntil &&
      passwordAccount.lockedUntil > new Date()
    ) {
      throw new UnauthorizedException('Account is temporarily locked.');
    }

    const passwordMatches = await this.passwordService.compare(
      password,
      passwordAccount.passwordHash,
    );

    if (!passwordMatches) {
      const attempts = Number(passwordAccount.failedLoginAttempts) + 1;
      const userId: string = user.id;
      if (attempts >= MAX_LOGIN_ATTEMPTS) {
        await this.authAccountsService.lockAccount(
          passwordAccount.id,
          userId,
          new Date(Date.now() + ACCOUNT_LOCK_DURATION),
        );

        await this.authAccountsService.resetFailedLoginAttempts(
          passwordAccount.id,
        );
        await this.auditService.create({
          action: AuditAction.LOGIN_FAILED,
          userId: user.id,
        });

        throw new UnauthorizedException(
          'Account locked. Try again in 15 minutes.',
        );
      }

      await this.authAccountsService.incrementFailedLoginAttempts(
        passwordAccount.id,
      );

      throw new UnauthorizedException('Invalid credentials');
    }

    await this.auditService.create({
      action: AuditAction.LOGIN_SUCCESS,
      userId: user.id,
    });

    await this.authAccountsService.resetFailedLoginAttempts(passwordAccount.id);
    const tokens = this.createSessionAndTokens(user);
    return { tokens, user };
  }
  // Refresh token service
  async refresh(refreshToken: string) {
    // const { refreshToken } = refreshTokenDto;

    let payload: JwtPayload;

    try {
      payload =
        await this.tokenService.verifyRefreshToken<JwtPayload>(refreshToken);
    } catch {
      throw new UnauthorizedException('Invalid refresh token');
    }

    const session = await this.sessionsService.findActiveById(payload.sid);

    if (!session) {
      throw new UnauthorizedException('Invalid session');
    }
    const refreshTokenHash = session.refreshTokenHash;

    const previousRefreshTokenHash = session.previousRefreshTokenHash;

    if (refreshTokenHash === null) {
      throw new UnauthorizedException('Invalid session');
    }

    const isRefreshTokenValid = await this.passwordService.compareRefreshToken(
      refreshToken,
      refreshTokenHash,
    );

    if (!isRefreshTokenValid) {
      if (previousRefreshTokenHash) {
        const isPreviousRefreshTokenValid =
          await this.passwordService.compareRefreshToken(
            refreshToken,
            previousRefreshTokenHash,
          );

        if (isPreviousRefreshTokenValid) {
          await this.sessionsService.revokeAll(payload.sub);

          throw new UnauthorizedException(
            'Refresh token reuse detected. Please sign in again.',
          );
        }
      }
      await this.auditService.create({
        action: AuditAction.REFRESH_TOKEN_REUSE,
        userId: session.user.id,
      });

      throw new UnauthorizedException('Invalid refresh token');
    }

    const tokens = await this.tokenService.generateTokenPair({
      sub: session.user.id,
      sid: session.id,
      role: session.user.role,
    });

    const refreshTokenHas = await this.passwordService.hashRefreshToken(
      tokens.refreshToken,
    );

    await this.sessionsService.updateRefreshToken(session.id, refreshTokenHas);

    await this.sessionsService.touch(session.id);
    await this.auditService.create({
      action: AuditAction.LOGIN_SUCCESS,
      userId: session.userId,
    });

    return tokens;
  }
  // Logiut service
  async logout(sessionId: string) {
    const session = await this.sessionsService.revoke(sessionId);
    const userId = session.userId;
    await this.auditService.create({
      action: AuditAction.LOGOUT,
      userId,
    });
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
    await this.auditService.create({
      action: AuditAction.EMAIL_VERIFIED,
      userId: updatedUser.id,
    });
    return {
      message: 'Email verified successfully',
    };
  }

  async resendVerificationEmail(email: string) {
    const user = await this.usersService.findByEmail(email);

    /**
     * Never reveal whether the email exists.
     */
    if (!user) {
      return {
        message: 'If an account exists, a verification email has been sent.',
      };
    }

    if (user.emailVerified) {
      throw new BadRequestException('Email has already been verified.');
    }

    const verificationToken = generateToken();

    const verificationExpiresAt = new Date(Date.now() + 24 * 60 * 60 * 1000);

    await this.usersService.updateEmailVerificationToken(
      user.id,
      verificationToken,
      verificationExpiresAt,
    );

    const verificationUrl =
      process.env.APP_URL + `/verify?token=${verificationToken}`;

    await this.mailService.sendVerifyEmail(
      user.email,
      user.firstName,
      verificationUrl,
    );

    return {
      message: 'If an account exists, a verification email has been sent.',
    };
  }

  // ChangePassword Service
  async changePassword(
    userId: string,
    changePasswordDto: ChangePasswordDto,
    sessionId?: string,
  ) {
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
    await this.sessionsService.revokeAll(userId, sessionId);

    await this.auditService.create({
      action: AuditAction.PASSWORD_CHANGED,
      userId,
    });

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
      passwordResetToken: null,
      passwordResetExpiresAt: null,
    });

    await this.sessionsService.revokeAll(authAccount.userId);
    await this.auditService.create({
      action: AuditAction.PASSWORD_RESET_REQUESTED,
      userId: authAccount.userId,
    });
    return {
      message: 'Password has been reset successfully',
    };
  }

  // Login with google. For existing users create auth acc if non and for new users create their account and auth acct
  async googleLogin(googleUser: GoogleUserDto) {
    const googleAccount = await this.authAccountsService.findGoogleAccount(
      googleUser.providerAccountId,
    );

    if (googleAccount) {
      return this.createSessionAndTokens(googleAccount.user);
    }

    const existingUser = await this.usersService.findByEmailWithAuth(
      googleUser.email,
    );

    if (!existingUser) {
      const user = await this.usersService.createGoogleUser({
        email: googleUser.email,
        firstName: googleUser.firstName,
        lastName: googleUser.lastName,
        emailVerified: googleUser.emailVerified,
        providerAccountId: googleUser.providerAccountId,
      });
      return this.createSessionAndTokens(user);
    }

    await this.authAccountsService.create({
      provider: AuthProvider.GOOGLE,
      providerAccountId: googleUser.providerAccountId,
      user: {
        connect: {
          id: existingUser.id,
        },
      },
    });
    await this.auditService.create({
      action: AuditAction.GOOGLE_LOGIN,
      userId: existingUser.id,
    });

    return this.createSessionAndTokens(existingUser);
  }

  private async createSessionAndTokens(
    user: {
      id: string;
      role: Role | null;
    },
    metadata?: {
      ipAddress?: string;
      userAgent?: string;
    },
  ) {
    const session = await this.sessionsService.create({
      userId: user.id,
      refreshTokenHash: null,
      expiresAt: this.tokenService.getRefreshTokenExpiryDate(),
      ipAddress: metadata?.ipAddress,
      userAgent: metadata?.userAgent,
    });

    const tokens = await this.tokenService.generateTokenPair({
      sub: user.id,
      sid: session.id,
      role: user.role,
    });

    const refreshTokenHash = await this.passwordService.hashRefreshToken(
      tokens.refreshToken,
    );

    await this.sessionsService.updateRefreshToken(session.id, refreshTokenHash);

    return {
      ...tokens,
    };
  }
}
