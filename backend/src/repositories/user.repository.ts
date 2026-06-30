import type { Prisma, PrismaClient } from '@prisma/client';

export type UserProfileWithRoles = Prisma.UserProfileGetPayload<{
  include: {
    roles: {
      include: {
        role: true;
      };
    };
  };
}>;

export class UserRepository {
  constructor(private readonly prisma: PrismaClient) {}

  async createProfile(input: { supabaseUserId: string; email: string; fullName: string }) {
    return this.prisma.userProfile.create({
      data: {
        supabaseUserId: input.supabaseUserId,
        email: input.email,
        fullName: input.fullName,
      },
    });
  }

  async findBySupabaseUserId(supabaseUserId: string): Promise<UserProfileWithRoles | null> {
    return this.prisma.userProfile.findUnique({
      where: { supabaseUserId },
      include: {
        roles: {
          include: {
            role: true,
          },
        },
      },
    });
  }

  async assignRole(userProfileId: string, roleId: string) {
    return this.prisma.userRole.upsert({
      where: {
        userId_roleId: {
          userId: userProfileId,
          roleId,
        },
      },
      create: {
        userId: userProfileId,
        roleId,
      },
      update: {},
    });
  }
}