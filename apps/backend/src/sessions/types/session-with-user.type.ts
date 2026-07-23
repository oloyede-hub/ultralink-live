import { Prisma } from 'src/generated/prisma/client';

export type SessionWithUser = Prisma.SessionGetPayload<{
  include: {
    user: true;
  };
}>;
