import type { SupabaseClient } from '@supabase/supabase-js';
import type { RoleRecord, UserProfileRecord, UserProfileWithRoles, UserRoleRecord } from './db.types';

type UserProfileRow = {
  id: string;
  supabase_user_id: string;
  email: string;
  full_name: string;
  is_active: boolean;
  created_at: string;
  updated_at: string;
};

type UserRoleRow = {
  id: string;
  role_id: string;
  assigned_at: string;
  role:
    | {
        id: string;
        code: string;
        name: string;
        created_at: string;
        updated_at: string;
      }
    | {
        id: string;
        code: string;
        name: string;
        created_at: string;
        updated_at: string;
      }[];
};

export type { UserProfileWithRoles } from './db.types';

export class UserRepository {
  constructor(private readonly supabase: SupabaseClient) {}

  async createProfile(input: { supabaseUserId: string; email: string; fullName: string }): Promise<UserProfileRecord> {
    const { data, error } = await this.supabase
      .from('user_profiles')
      .insert({
        supabase_user_id: input.supabaseUserId,
        email: input.email,
        full_name: input.fullName,
      })
      .select('id, supabase_user_id, email, full_name, is_active, created_at, updated_at')
      .single();

    if (error || !data) {
      throw new Error(`No fue posible crear el perfil del usuario: ${error?.message ?? 'sin datos'}`);
    }

    return this.mapProfileRow(data as UserProfileRow);
  }

  async findBySupabaseUserId(supabaseUserId: string): Promise<UserProfileWithRoles | null> {
    const { data: profile, error: profileError } = await this.supabase
      .from('user_profiles')
      .select('id, supabase_user_id, email, full_name, is_active, created_at, updated_at')
      .eq('supabase_user_id', supabaseUserId)
      .maybeSingle();

    if (profileError) {
      throw new Error(`No fue posible buscar el perfil: ${profileError.message}`);
    }

    if (!profile) {
      return null;
    }

    const { data: roles, error: rolesError } = await this.supabase
      .from('user_roles')
      .select('id, role_id, assigned_at, role:roles(id, code, name, created_at, updated_at)')
      .eq('user_id', profile.id)
      .order('assigned_at', { ascending: true });

    if (rolesError) {
      throw new Error(`No fue posible cargar los roles del perfil: ${rolesError.message}`);
    }

    return {
      ...this.mapProfileRow(profile as UserProfileRow),
      roles: (roles ?? []).map((roleAssignment) => this.mapRoleAssignmentRow(roleAssignment as UserRoleRow)),
    };
  }

  async findById(userProfileId: string): Promise<UserProfileRecord | null> {
    const { data, error } = await this.supabase
      .from('user_profiles')
      .select('id, supabase_user_id, email, full_name, is_active, created_at, updated_at')
      .eq('id', userProfileId)
      .maybeSingle();

    if (error) {
      throw new Error(`No fue posible buscar el perfil: ${error.message}`);
    }

    return data ? this.mapProfileRow(data as UserProfileRow) : null;
  }

  async findByEmail(email: string): Promise<UserProfileRecord | null> {
    const { data, error } = await this.supabase
      .from('user_profiles')
      .select('id, supabase_user_id, email, full_name, is_active, created_at, updated_at')
      .ilike('email', email)
      .maybeSingle();

    if (error) {
      throw new Error(`No fue posible buscar el perfil por email: ${error.message}`);
    }

    return data ? this.mapProfileRow(data as UserProfileRow) : null;
  }

  async deactivateProfile(userProfileId: string): Promise<void> {
    const { error } = await this.supabase
      .from('user_profiles')
      .update({ is_active: false })
      .eq('id', userProfileId);

    if (error) {
      throw new Error(`No fue posible desactivar el perfil: ${error.message}`);
    }
  }

  async assignRole(userProfileId: string, roleId: string) {
    const { data, error } = await this.supabase
      .from('user_roles')
      .upsert(
        {
          user_id: userProfileId,
          role_id: roleId,
        },
        { onConflict: 'user_id,role_id' },
      )
      .select('id, user_id, role_id, assigned_at')
      .single();

    if (error || !data) {
      throw new Error(`No fue posible asignar el rol al usuario: ${error?.message ?? 'sin datos'}`);
    }

    return data;
  }

  private mapProfileRow(row: UserProfileRow): UserProfileRecord {
    return {
      id: row.id,
      supabaseUserId: row.supabase_user_id,
      email: row.email,
      fullName: row.full_name,
      isActive: row.is_active,
      createdAt: new Date(row.created_at),
      updatedAt: new Date(row.updated_at),
    };
  }

  private mapRoleAssignmentRow(row: UserRoleRow): UserRoleRecord {
    const roleData = Array.isArray(row.role) ? row.role[0] : row.role;

    if (!roleData) {
      throw new Error('No fue posible resolver el rol asignado al usuario.');
    }

    const role: RoleRecord = {
      id: roleData.id,
      code: roleData.code as RoleRecord['code'],
      name: roleData.name,
      createdAt: new Date(roleData.created_at),
      updatedAt: new Date(roleData.updated_at),
    };

    return {
      id: row.id,
      roleId: row.role_id,
      assignedAt: new Date(row.assigned_at),
      role,
    };
  }
}