import type { SupabaseClient } from '@supabase/supabase-js';
import { buildOptionalTableHint, isMissingOptionalTableError } from '../lib/optional-table';

interface NotificationDismissalRow {
  notification_id: string;
}

export class NotificationDismissalRepository {
  private warnedMissingTable = false;

  constructor(private readonly supabase: SupabaseClient) {}

  async dismiss(userProfileId: string, notificationIds: string[]): Promise<boolean> {
    if (!notificationIds.length) {
      return true;
    }

    const rows = notificationIds.map((notificationId) => ({
      user_profile_id: userProfileId,
      notification_id: notificationId,
      dismissed_at: new Date().toISOString(),
    }));

    const { error } = await this.supabase
      .from('notification_dismissals')
      .upsert(rows, { onConflict: 'user_profile_id,notification_id' });

    if (!error) {
      return true;
    }

    if (isMissingOptionalTableError(error, 'notification_dismissals')) {
      this.warnMissingTableOnce();
      return false;
    }

    throw new Error(`No fue posible descartar las notificaciones: ${error.message}`);
  }

  async findDismissedIds(userProfileId: string): Promise<string[]> {
    const { data, error } = await this.supabase
      .from('notification_dismissals')
      .select('notification_id')
      .eq('user_profile_id', userProfileId);

    if (!error) {
      return (data ?? []).map((row) => (row as NotificationDismissalRow).notification_id);
    }

    if (isMissingOptionalTableError(error, 'notification_dismissals')) {
      this.warnMissingTableOnce();
      return [];
    }

    throw new Error(`No fue posible cargar notificaciones descartadas: ${error.message}`);
  }

  private warnMissingTableOnce(): void {
    if (this.warnedMissingTable) {
      return;
    }

    this.warnedMissingTable = true;
    console.warn(
      `[gemela-ai] Tabla notification_dismissals no encontrada. ${buildOptionalTableHint('notification_dismissals')}`,
    );
  }
}
