export interface Profile {
  id: string;
  firstName: string;
  lastName: string;
  email: string;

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
  professionalTitle?: string;
  profession?: string;
  specialty?: string;
  licenseNumber?: string;
  hospital?: string;
  department?: string;
  country?: string;
  timezone?: string;
  avatarUrl?: string;
}

export interface UpdatePreferencesPayload {
  emailNotifications?: boolean;
  desktopNotifications?: boolean;
  darkMode?: boolean;
}
