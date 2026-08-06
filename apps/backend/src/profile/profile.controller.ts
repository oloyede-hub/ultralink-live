import { Body, Controller, Get, Patch, Post, UseGuards } from '@nestjs/common';

import { JwtAuthGuard } from 'src/auth/guards/jwt-auth.guard';
import { CurrentUser } from 'src/auth/decorators/current-user.decorator';

import { ProfileService } from './profile.service';

import { CompleteProfileDto } from './dto/complete-profile.dto';
import { UpdatePreferencesDto } from './dto/update-preferences.dto';
import { UploadAvatarDto } from './dto/upload-avatar.dto';

@Controller('profile')
@UseGuards(JwtAuthGuard)
export class ProfileController {
  constructor(private readonly profileService: ProfileService) {}

  @Get()
  getProfile(@CurrentUser('sub') user: { userId: string }) {
    console.log('User ID:', user.userId); // Log the user ID to the console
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
  updateAvatar(
    @CurrentUser('sub') user: { userId: string },
    @Body() dto: UploadAvatarDto,
  ) {
    return this.profileService.updateAvatar(user.userId, dto);
  }
}
