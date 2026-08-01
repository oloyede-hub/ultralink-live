import { Injectable } from '@nestjs/common';
import { AuditLog, Prisma } from 'src/generated/prisma/client';
import { AuditAction } from 'src/generated/prisma/enums';
import { PrismaService } from 'src/prisma/prisma.service';

@Injectable()
export class AuditService {
  constructor(private readonly prisma: PrismaService) {}

  create(data: {
    action: AuditAction;
    userId?: string;
    ipAddress?: string;
    userAgent?: string;
    metadata?: Prisma.InputJsonValue;
  }): Promise<AuditLog> {
    // eslint-disable-next-line @typescript-eslint/no-unsafe-return, @typescript-eslint/no-unsafe-call, @typescript-eslint/no-unsafe-member-access
    return this.prisma.auditLog.create({
      data: {
        // eslint-disable-next-line @typescript-eslint/no-unsafe-assignment
        action: data.action,
        ipAddress: data.ipAddress,
        userAgent: data.userAgent,
        metadata: data.metadata,
        user: data.userId
          ? {
              connect: {
                id: data.userId,
              },
            }
          : undefined,
      },
    });
  }
}
