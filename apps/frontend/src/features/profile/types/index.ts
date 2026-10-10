export interface Profile {
  id: string;
  firstName: string;
  lastName: string;
  email: string;
  emailVerified: boolean;
  createdAt: string;
  lastLoginAt: string | null;
  hasPassword: boolean;
  phoneNumber: string | null;
  location: string | null;
  bio: string | null;
  yearsExperience: number | null;
  registrationAuthority: string | null;

  avatarUrl: string | null;

  professionalTitle: string | null;
  profession: string | null;
  specialty: string | null;
  licenseNumber: string | null;

  hospital: string | null;
  department: string | null;
  country: string | null;
  timezone: string | null;

  emailNotifications: boolean;
  desktopNotifications: boolean;
  darkMode: boolean;

  profileCompleted: boolean;
}

export interface CompleteProfilePayload {
  firstName?: string;
  lastName?: string;
  phoneNumber?: string;
  location?: string;
  bio?: string;
  yearsExperience?: number | null;
  registrationAuthority?: string;
  professionalTitle?: string;
  profession?: string;
  specialty?: string;
  licenseNumber?: string;
  hospital?: string;
  department?: string;
  country?: string;
  timezone?: string;
}

export interface UpdatePreferencesPayload {
  timezone?: string;
  emailNotifications?: boolean;
  desktopNotifications?: boolean;
  darkMode?: boolean;
}
