import {
  BadRequestException,
  Injectable,
  NotFoundException,
  ServiceUnavailableException,
} from '@nestjs/common';

import { PrismaService } from 'src/prisma/prisma.service';

import { CompleteProfileDto } from './dto/complete-profile.dto';
import { UpdatePreferencesDto } from './dto/update-preferences.dto';
import { profileSelect } from './profile.select';
import { StorageService } from 'src/storage/storage.service';
import { validateAvatar } from './avatar-validation';

@Injectable()
export class ProfileService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly storage: StorageService,
  ) {}

  private present(
    user: NonNullable<Awaited<ReturnType<ProfileService['findProfile']>>>,
  ) {
    const { authAccounts, auditLogs, ...profile } = user;
    return {
      ...profile,
      lastLoginAt: auditLogs[0]?.createdAt ?? null,
      hasPassword: authAccounts.some(
        (account) => account.provider === 'PASSWORD',
      ),
    };
  }

  private findProfile(userId: string) {
    return this.prisma.user.findUnique({
      where: { id: userId, deletedAt: null },
      select: profileSelect,
    });
  }

  private validateTimezone(timezone?: string) {
    if (timezone === undefined) return;
    try {
      new Intl.DateTimeFormat('en', { timeZone: timezone }).format();
    } catch {
      throw new BadRequestException('Choose a valid IANA timezone.');
    }
  }

  /**
   * Get authenticated user's profile
   */
  async getProfile(userId: string) {
    const user = await this.findProfile(userId);

    if (!user) {
      throw new NotFoundException('User not found');
    }

    return this.present(user);
  }

  /**
   * Complete onboarding profile
   */
  async completeProfile(userId: string, dto: CompleteProfileDto) {
    this.validateTimezone(dto.timezone);
    const user = await this.prisma.user.update({
      where: {
        id: userId,
        deletedAt: null,
      },
      data: {
        firstName: dto.firstName,
        lastName: dto.lastName,
        phoneNumber: dto.phoneNumber,
        location: dto.location,
        bio: dto.bio,
        yearsExperience: dto.yearsExperience,
        registrationAuthority: dto.registrationAuthority,
        professionalTitle: dto.professionalTitle,
        profession: dto.profession,
        specialty: dto.specialty,
        licenseNumber: dto.licenseNumber,

        hospital: dto.hospital,
        department: dto.department,
        country: dto.country,
        timezone: dto.timezone,

        profileCompleted: true,
      },
      select: profileSelect,
    });
    return this.present(user);
  }

  /**
   * Update preferences after onboarding
   */
  async updatePreferences(userId: string, dto: UpdatePreferencesDto) {
    this.validateTimezone(dto.timezone);
    const user = await this.prisma.user.update({
      where: {
        id: userId,
        deletedAt: null,
      },
      data: {
        timezone: dto.timezone,
        emailNotifications: dto.emailNotifications,
        desktopNotifications: dto.desktopNotifications,
        darkMode: dto.darkMode,
      },
      select: profileSelect,
    });
    return this.present(user);
  }

  /**
   * Update avatar
   */
  async updateAvatar(
    userId: string,
    file?: { buffer: Buffer; mimetype: string; size: number },
  ) {
    const image = validateAvatar(file);
    const current = await this.getProfile(userId);
    let avatarUrl: string;
    try {
      avatarUrl = await this.storage.uploadAvatar(
        userId,
        image.buffer,
        image.mimetype,
      );
    } catch {
      throw new ServiceUnavailableException(
        'Photo storage is unavailable. Please try again later.',
      );
    }
    try {
      const user = await this.prisma.user.update({
        where: { id: userId, deletedAt: null },
        data: { avatarUrl },
        select: profileSelect,
      });
      await this.storage
        .removeAvatar(userId, current.avatarUrl)
        .catch(() => undefined);
      return this.present(user);
    } catch (error) {
      await this.storage.removeAvatar(userId, avatarUrl).catch(() => undefined);
      throw error;
    }
  }

  async removeAvatar(userId: string) {
    const current = await this.getProfile(userId);
    const user = await this.prisma.user.update({
      where: { id: userId, deletedAt: null },
      data: { avatarUrl: null },
      select: profileSelect,
    });
    await this.storage
      .removeAvatar(userId, current.avatarUrl)
      .catch(() => undefined);
    return this.present(user);
  }

  memberships(userId: string) {
    return this.prisma.workspaceMember.findMany({
      where: { userId },
      select: {
        id: true,
        role: true,
        joinedAt: true,
        workspace: {
          select: {
            id: true,
            name: true,
            slug: true,
            ownerId: true,
            logoUrl: true,
          },
        },
      },
      orderBy: { joinedAt: 'asc' },
    });
  }
}
