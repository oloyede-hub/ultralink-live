import { randomBytes } from 'crypto';

export function generateInviteCodes(): {
  token: string;
  code: string;
  expiresAt: Date;
} {
  const token = randomBytes(32).toString('hex');

  const code = randomBytes(4).toString('hex').toUpperCase();

  const expiresAt = new Date(Date.now() + 1000 * 60 * 60 * 24 * 7);

  return {
    token,
    code,
    expiresAt,
  };
}
