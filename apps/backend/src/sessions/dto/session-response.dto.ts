export interface CreateSessionInput {
  userId: string;
  refreshTokenHash: string | null;
  expiresAt: Date;
  ipAddress?: string;
  userAgent?: string;
}
