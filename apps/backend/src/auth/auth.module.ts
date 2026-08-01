import { Module } from '@nestjs/common';
import { JwtModule } from '@nestjs/jwt';
import { PassportModule } from '@nestjs/passport';

import { AuthController } from './auth.controller';
import { AuthService } from './auth.service';
import { AuthAccountsService } from './auth-accounts.service';
import { PasswordService } from './password.service';

import { UsersModule } from 'src/users/users.module';
import { PrismaModule } from 'src/prisma/prisma.module';
import { JwtStrategy } from './strategies/jwt.strategy';
import authConfig from './config/auth.config';
import { ConfigModule } from '@nestjs/config';
import { MailModule } from 'src/mail/mail.module';
import { GoogleStrategy } from './strategies/google.strategy';
import { TokenService } from './services/token.service';
import { SessionsModule } from 'src/sessions/sessions.module';
import { AuditModule } from 'src/audit/audit.module';
import { CookieService } from './services/cookie-service';

@Module({
  imports: [
    ConfigModule.forFeature(authConfig),
    PrismaModule,
    UsersModule,
    PassportModule,
    SessionsModule,
    AuditModule,
    MailModule,

    JwtModule.registerAsync({
      imports: [ConfigModule.forFeature(authConfig)],
      inject: [authConfig.KEY],
      useFactory: (config: ReturnType<typeof authConfig>) => ({
        secret: config.jwtSecret,
        signOptions: {
          expiresIn: config.jwtExpiresIn as `${number}${'s' | 'm' | 'h' | 'd'}`,
        },
      }),
    }),
  ],
  controllers: [AuthController],
  providers: [
    AuthService,
    AuthAccountsService,
    PasswordService,
    TokenService,
    CookieService,
    JwtStrategy,
    GoogleStrategy,
  ],
  exports: [AuthService, JwtModule],
})
export class AuthModule {}
