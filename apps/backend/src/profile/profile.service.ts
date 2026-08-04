import { Injectable, NotFoundException } from '@nestjs/common';

import { PrismaService } from 'src/prisma/prisma.service';

import { CompleteProfileDto } from './dto/complete-profile.dto';
import { UpdatePreferencesDto } from './dto/update-preferences.dto';
import { profileSelect } from './profile.select';
import { UploadAvatarDto } from './dto/upload-avatar.dto';

@Injectable()
export class ProfileService {
  constructor(private readonly prisma: PrismaService) {}

  /**
   * Get authenticated user's profile
   */
  async getProfile(userId: string) {
    const user = await this.prisma.user.findUnique({
      where: {
        id: userId,
      },
      select: profileSelect,
    });

    if (!user) {
      throw new NotFoundException('User not found');
    }

    return user;
  }

  /**
   * Complete onboarding profile
   */
  async completeProfile(userId: string, dto: CompleteProfileDto) {
    return this.prisma.user.update({
      where: {
        id: userId,
      },
      data: {
        professionalTitle: dto.professionalTitle,
        profession: dto.profession,
        specialty: dto.specialty,
        licenseNumber: dto.licenseNumber,

        hospital: dto.hospital,
        department: dto.department,
        country: dto.country,
        timezone: dto.timezone,

        avatarUrl: dto.avatarUrl,

        profileCompleted: true,
      },
      select: profileSelect,
    });
  }

  /**
   * Update preferences after onboarding
   */
  async updatePreferences(userId: string, dto: UpdatePreferencesDto) {
    return this.prisma.user.update({
      where: {
        id: userId,
      },
      data: {
        emailNotifications: dto.emailNotifications,
        desktopNotifications: dto.desktopNotifications,
        darkMode: dto.darkMode,
      },
      select: profileSelect,
    });
  }

  /**
   * Update avatar
   */
  async updateAvatar(userId: string, dto: UploadAvatarDto) {
    return this.prisma.user.update({
      where: {
        id: userId,
      },
      data: {
        avatarUrl: dto.avatarUrl,
      },
      select: profileSelect,
    });
  }
}
