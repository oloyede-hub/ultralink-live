import { PrismaService } from 'src/prisma/prisma.service';
import { CreateUserInput } from './dto/create-user.input';
import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { AuthProvider, Role } from 'src/generated/prisma/enums';
import { ListUsersDto } from './dto/list-users.dto';

@Injectable()
export class UsersService {
  constructor(private readonly prisma: PrismaService) {}

  async create(input: CreateUserInput) {
    return this.prisma.user.create({
      data: {
        email: input.email,
        firstName: input.firstName,
        lastName: input.lastName,
      },
    });
  }

  async findById(id: string) {
    return this.prisma.user.findUnique({
      where: { id },
    });
  }

  async findByEmail(email: string) {
    return this.prisma.user.findUnique({
      where: { email },
    });
  }

  async update(id: string, data: Partial<CreateUserInput>) {
    return this.prisma.user.update({
      where: { id },
      data,
    });
  }

  async findByEmailWithAuth(email: string) {
    return this.prisma.user.findUnique({
      where: {
        email,
      },
      include: {
        authAccounts: true,
      },
    });
  }

  async updateEmailVerificationToken(
    userId: string,
    token: string,
    expiresAt: Date,
  ) {
    return this.prisma.user.update({
      where: {
        id: userId,
      },
      data: {
        emailVerificationToken: token,
        emailVerificationExpiresAt: expiresAt,
      },
    });
  }

  async findByEmailVerificationToken(token: string) {
    return this.prisma.user.findFirst({
      where: {
        emailVerificationToken: token,
      },
    });
  }

  async verifyEmail(userId: string) {
    return this.prisma.user.update({
      where: {
        id: userId,
      },
      data: {
        emailVerified: true,
        emailVerificationToken: null,
        emailVerificationExpiresAt: null,
      },
    });
  }

  findByIdWithAuth(id: string) {
    return this.prisma.user.findUnique({
      where: {
        id,
      },
      include: {
        authAccounts: true,
      },
    });
  }

  updateRole(userId: string, currentUserId: string, role: Role) {
    if (userId === currentUserId) {
      throw new BadRequestException('You cannot change your own role.');
    }
    return this.prisma.user.update({
      where: {
        id: userId,
      },
      data: {
        role,
      },
      select: {
        id: true,
        firstName: true,
        lastName: true,
        email: true,
        role: true,
        updatedAt: true,
      },
    });
  }

  async findAll(dto: ListUsersDto) {
    const { page, limit, search } = dto;

    const skip = (page - 1) * limit;

    const where = {
      deletedAt: null,
      ...(dto.membershipRole
        ? { workspaceMemberships: { some: { role: dto.membershipRole } } }
        : {}),
      ...(search
        ? {
            OR: [
              {
                firstName: {
                  contains: search,
                  mode: 'insensitive' as const,
                },
              },
              {
                lastName: {
                  contains: search,
                  mode: 'insensitive' as const,
                },
              },
              {
                email: {
                  contains: search,
                  mode: 'insensitive' as const,
                },
              },
            ],
          }
        : {}),
    };

    const [users, total] = await this.prisma.$transaction([
      this.prisma.user.findMany({
        where,
        skip,
        take: limit,
        orderBy: {
          createdAt: 'desc',
        },
        select: {
          id: true,
          firstName: true,
          lastName: true,
          email: true,
          role: true,
          emailVerified: true,
          createdAt: true,
          _count: { select: { workspaceMemberships: true } },
        },
      }),
      this.prisma.user.count({ where }),
    ]);

    return {
      data: users,
      meta: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit),
      },
    };
  }

  // Find Users by Admin
  findByIdForAdmin(id: string) {
    return this.prisma.user.findUnique({
      where: {
        id,
      },
      select: {
        id: true,
        firstName: true,
        lastName: true,
        email: true,
        role: true,
        emailVerified: true,
        createdAt: true,
        updatedAt: true,
      },
    });
  }

  // Soft Delete Service
  async softDelete(targetUserId: string, currentUserId: string) {
    if (targetUserId === currentUserId) {
      throw new BadRequestException('You cannot delete your own account.');
    }

    const user = await this.prisma.user.findUnique({
      where: {
        id: targetUserId,
      },
    });

    if (!user) {
      throw new NotFoundException('User not found.');
    }

    if (user.role === Role.SUPER_ADMIN) {
      const adminCount = await this.prisma.user.count({
        where: {
          role: Role.SUPER_ADMIN,
          deletedAt: null,
        },
      });

      if (adminCount <= 1) {
        throw new BadRequestException('Cannot delete the last administrator');
      }
    }

    return this.prisma.user.update({
      where: {
        id: targetUserId,
      },
      data: {
        deletedAt: new Date(),
      },
      select: {
        id: true,
        firstName: true,
        lastName: true,
        email: true,
        role: true,
        deletedAt: true,
      },
    });
  }

  // Restore a deleted user and it's for only admin
  async restore(userId: string) {
    const user = await this.prisma.user.findUnique({
      where: {
        id: userId,
      },
    });

    if (!user) {
      throw new NotFoundException('User not found.');
    }

    return this.prisma.user.update({
      where: {
        id: userId,
      },
      data: {
        deletedAt: null,
      },
      select: {
        id: true,
        firstName: true,
        lastName: true,
        email: true,
        role: true,
        deletedAt: true,
      },
    });
  }

  async createGoogleUser(input: {
    email: string;
    firstName: string;
    lastName: string;
    emailVerified: boolean;
    providerAccountId: string;
  }) {
    return this.prisma.user.create({
      data: {
        email: input.email,
        firstName: input.firstName,
        lastName: input.lastName,
        emailVerified: input.emailVerified,
        authAccounts: {
          create: {
            provider: AuthProvider.GOOGLE,
            providerAccountId: input.providerAccountId,
          },
        },
      },
    });
  }
}
