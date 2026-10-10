import {
  Body,
  Controller,
  Delete,
  Get,
  Patch,
  Post,
  UploadedFile,
  UseGuards,
  UseInterceptors,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { AVATAR_MAX_BYTES } from './avatar-validation';

import { JwtAuthGuard } from 'src/auth/guards/jwt-auth.guard';
import { CurrentUser } from 'src/auth/decorators/current-user.decorator';

import { ProfileService } from './profile.service';

import { CompleteProfileDto } from './dto/complete-profile.dto';
import { UpdatePreferencesDto } from './dto/update-preferences.dto';

@Controller('profile')
@UseGuards(JwtAuthGuard)
export class ProfileController {
  constructor(private readonly profileService: ProfileService) {}

  @Get()
  getProfile(@CurrentUser('sub') user: { userId: string }) {
    return this.profileService.getProfile(user.userId);
  }

  @Patch()
  completeProfile(
    @CurrentUser('sub') user: { userId: string },
    @Body() dto: CompleteProfileDto,
  ) {
    return this.profileService.completeProfile(user.userId, dto);
  }

  @Patch('preferences')
  updatePreferences(
    @CurrentUser('sub') user: { userId: string },
    @Body() dto: UpdatePreferencesDto,
  ) {
    return this.profileService.updatePreferences(user.userId, dto);
  }

  @Post('avatar')
  @UseInterceptors(
    FileInterceptor('avatar', {
      limits: { fileSize: AVATAR_MAX_BYTES, files: 1 },
    }),
  )
  updateAvatar(
    @CurrentUser('sub') user: { userId: string },
    @UploadedFile() file: { buffer: Buffer; mimetype: string; size: number },
  ) {
    return this.profileService.updateAvatar(user.userId, file);
  }

  @Delete('avatar')
  removeAvatar(@CurrentUser() user: { userId: string }) {
    return this.profileService.removeAvatar(user.userId);
  }

  @Get('workspaces')
  memberships(@CurrentUser() user: { userId: string }) {
    return this.profileService.memberships(user.userId);
  }
}
