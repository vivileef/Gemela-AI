import type { PrismaClient } from '@prisma/client';
import type { RoleCode } from '../dto/auth.dto';

export interface RoleRecord {
  id: string;
  code: RoleCode;
  name: string;
}

export interface RoleSeed {
  code: RoleCode;
  name: string;
}

export class RoleRepository {
  constructor(private readonly prisma: PrismaClient) {}

  async ensureDefaults(defaultRoles: RoleSeed[]): Promise<RoleRecord[]> {
    const roles = await Promise.all(
      defaultRoles.map((role) => {
        return this.prisma.role.upsert({
          where: { code: role.code },
          create: role,
          update: {
            name: role.name,
          },
        });
      }),
    );

    return roles.map((role) => ({
      ...role,
      code: role.code as RoleCode,
    }));
  }

  async findByCode(code: RoleCode): Promise<RoleRecord | null> {
    const role = await this.prisma.role.findUnique({
      where: { code },
    });

    if (!role) {
      return null;
    }

    return {
      ...role,
      code: role.code as RoleCode,
    };
  }
}