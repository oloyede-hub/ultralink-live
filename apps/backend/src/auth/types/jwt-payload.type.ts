import { Role } from 'src/generated/prisma/enums';

export type JwtPayload = {
  sub: string;
  sid: string;
  role: Role | null;
};
