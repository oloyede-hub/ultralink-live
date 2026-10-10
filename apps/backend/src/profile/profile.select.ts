import type { Prisma } from 'src/generated/prisma/client';
import { AuditAction } from 'src/generated/prisma/enums';
export const profileSelect = {
  id: true,

  firstName: true,
  lastName: true,
  email: true,
  emailVerified: true,
  createdAt: true,
  phoneNumber: true,
  location: true,
  bio: true,
  yearsExperience: true,
  registrationAuthority: true,
  authAccounts: {
    where: { provider: 'PASSWORD', passwordHash: { not: null } },
    select: { provider: true },
  },
  auditLogs: {
    where: {
      action: { in: [AuditAction.LOGIN_SUCCESS, AuditAction.GOOGLE_LOGIN] },
    },
    select: { createdAt: true },
    orderBy: { createdAt: 'desc' },
    take: 1,
  },

  avatarUrl: true,

  professionalTitle: true,
  profession: true,
  specialty: true,
  licenseNumber: true,

  hospital: true,
  department: true,
  country: true,
  timezone: true,

  emailNotifications: true,
  desktopNotifications: true,
  darkMode: true,

  profileCompleted: true,
} satisfies Prisma.UserSelect;
