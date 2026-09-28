export interface User {
  id: string;
  email: string;
  firstName: string;
  lastName: string;
  role: string | null;
  emailVerified: boolean;
}

export interface AuthResponse {
  accessToken: string;
  tokenType: 'Bearer';
  user: User;
}

export interface LoginDto {
  email: string;
  password: string;
}

export interface VerifyEmailDto {
  token: string;
}

export interface RegisterDto {
  firstName: string;
  lastName: string;
  email: string;
  password: string;
  inviteToken?: string;
}

export interface RegisterResponse {
  message: string;
  data: string;
  user: Pick<User, 'firstName' | 'lastName' | 'email' | 'emailVerified'>;
}

export interface ForgotPasswordDto {
  email: string;
}

export interface ResetPasswordDto {
  token: string;
  password: string;
}

export interface AuthUser {
  avatarUrl?: string | null;
  id: string;
  email: string;
  firstName: string;
  lastName: string;
  role: string | null;
}

export interface WorkspaceSummary {
  id: string;
  name: string;
  logoUrl: string;
  slug: string;
}

export interface WorkspaceMemberSummary {
  id: string;
  role: string;
}

export interface LoginResponse {
  accessToken: string;
  refreshToken: string;

  user: AuthUser;

  workspace: WorkspaceSummary | null;

  member: WorkspaceMemberSummary | null;
}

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
