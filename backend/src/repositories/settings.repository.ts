import type { SupabaseClient } from '@supabase/supabase-js';
import type { UpdateSettingsInput } from '../dto/productivity.dto';

interface SettingsRow {
  user_profile_id: string;
  display_name: string;
  role_label: string;
  email: string;
  notifications: boolean;
  email_updates: boolean;
  compact_mode: boolean;
  accent: string;
  theme: string;
  language: string;
  created_at: string;
  updated_at: string;
}

export interface UserSettingsRecord {
  userProfileId: string;
  displayName: string;
  roleLabel: string;
  email: string;
  notifications: boolean;
  emailUpdates: boolean;
  compactMode: boolean;
  accent: 'purple' | 'violet';
  theme: 'light' | 'dark';
  language: 'es' | 'en';
  createdAt: Date;
  updatedAt: Date;
}

export class SettingsRepository {
  constructor(private readonly supabase: SupabaseClient) {}

  async findByUserProfileId(userProfileId: string): Promise<UserSettingsRecord | null> {
    const { data, error } = await this.supabase
      .from('user_settings')
      .select('*')
      .eq('user_profile_id', userProfileId)
      .maybeSingle();

    if (error) {
      throw new Error(`No fue posible cargar la configuración: ${error.message}`);
    }

    return data ? this.mapRow(data as SettingsRow) : null;
  }

  async upsert(userProfileId: string, input: UpdateSettingsInput): Promise<UserSettingsRecord> {
    const { data, error } = await this.supabase
      .from('user_settings')
      .upsert(
        {
          user_profile_id: userProfileId,
          display_name: input.displayName,
          role_label: input.roleLabel,
          email: input.email,
          notifications: input.notifications,
          email_updates: input.emailUpdates,
          compact_mode: input.compactMode,
          accent: input.accent,
          theme: input.theme,
          language: input.language,
        },
        { onConflict: 'user_profile_id' },
      )
      .select('*')
      .single();

    if (error || !data) {
      throw new Error(`No fue posible guardar la configuración: ${error?.message ?? 'Error desconocido'}`);
    }

    return this.mapRow(data as SettingsRow);
  }

  async createDefaults(
    userProfileId: string,
    displayName: string,
    email: string,
    roleLabel: string,
  ): Promise<UserSettingsRecord> {
    return this.upsert(userProfileId, {
      displayName,
      roleLabel,
      email,
      notifications: true,
      emailUpdates: true,
      compactMode: false,
      accent: 'purple',
      theme: 'dark',
      language: 'es',
    });
  }

  private mapRow(row: SettingsRow): UserSettingsRecord {
    return {
      userProfileId: row.user_profile_id,
      displayName: row.display_name,
      roleLabel: row.role_label,
      email: row.email,
      notifications: row.notifications,
      emailUpdates: row.email_updates,
      compactMode: row.compact_mode,
      accent: row.accent as 'purple' | 'violet',
      theme: row.theme as 'light' | 'dark',
      language: row.language as 'es' | 'en',
      createdAt: new Date(row.created_at),
      updatedAt: new Date(row.updated_at),
    };
  }
}
