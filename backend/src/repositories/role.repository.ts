import type { SupabaseClient } from '@supabase/supabase-js';
import type { RoleCode } from '../dto/auth.dto';
import type { RoleRecord } from './db.types';

export interface RoleSeed {
  code: RoleCode;
  name: string;
}

export class RoleRepository {
  constructor(private readonly supabase: SupabaseClient) {}

  async ensureDefaults(defaultRoles: RoleSeed[]): Promise<RoleRecord[]> {
    return Promise.all(defaultRoles.map((role) => this.upsertRole(role)));
  }

  async findByCode(code: RoleCode): Promise<RoleRecord | null> {
    const { data, error } = await this.supabase
      .from('roles')
      .select('id, code, name, created_at, updated_at')
      .eq('code', code)
      .maybeSingle();

    if (error) {
      throw new Error(`No se pudo obtener el rol ${code}: ${error.message}`);
    }

    if (!data) {
      return null;
    }

    return this.mapRoleRow(data);
  }

  private async upsertRole(role: RoleSeed): Promise<RoleRecord> {
    const { data, error } = await this.supabase
      .from('roles')
      .upsert(
        {
          code: role.code,
          name: role.name,
        },
        { onConflict: 'code' },
      )
      .select('id, code, name, created_at, updated_at')
      .single();

    if (error || !data) {
      throw new Error(`No fue posible asegurar el rol ${role.code}: ${error?.message ?? 'sin datos'}`);
    }

    return this.mapRoleRow(data);
  }

  private mapRoleRow(row: { id: string; code: string; name: string; created_at: string; updated_at: string }): RoleRecord {
    return {
      id: row.id,
      code: row.code as RoleCode,
      name: row.name,
      createdAt: new Date(row.created_at),
      updatedAt: new Date(row.updated_at),
    };
  }
}