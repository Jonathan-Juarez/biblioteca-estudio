import { localBackupSource } from '../../../backup/data/sources/local_backup_source';
import { supabaseClient } from './supabase_client';

const BUCKET = 'backups';
const MAX_BACKUP_BYTES = 5 * 1024 * 1024;
const backupPath = (uid: string) => `${uid}/backup.json`;

function toFriendlyCloudError(err: unknown, fallback: string): Error {
  const msg = (err instanceof Error ? err.message : String(err ?? '')).toLowerCase();
  if (msg.includes('row-level security') || msg.includes('policy')) {
    return new Error('Tu respaldo en la nube es muy reciente. Espera unos minutos antes de volver a subir.');
  }
  if (msg.includes('not found') || msg.includes('object not found') || msg.includes('404')) {
    return new Error('Aún no tienes un respaldo guardado en la nube.');
  }
  if (msg.includes('failed to fetch') || msg.includes('network')) {
    return new Error('Sin conexión a internet. Intenta de nuevo en unos momentos.');
  }
  if (msg.includes('payload too large') || msg.includes('413')) {
    return new Error('El respaldo supera el tamaño máximo permitido (5 MB).');
  }
  return new Error(fallback);
}

// Cuenta si el dispositivo tiene datos de estudio propios para no sobrescribir la nube con vacío
function hasLocalStudyData(): boolean {
  const backup = localBackupSource.exportBackup();
  const dataKeys = ['lesson_notes', 'fe_jesus_notes', 'highlights', 'themes', 'studied_chapters', 'material_custom', 'material_categories', 'hymn_video_overrides'] as const;
  return dataKeys.some((ns) => (backup.records[ns]?.length ?? 0) > 0);
}

// Fuente de respaldo JSON privado en Supabase Storage y gestión de sesión Google
export const cloudBackupSource = {
  isConfigured(): boolean {
    return supabaseClient !== null;
  },

  async signInWithGoogle(): Promise<void> {
    if (!supabaseClient) throw new Error('El respaldo en la nube no está configurado.');
    const redirectTo = `${window.location.origin}/app/settings`;
    const { error } = await supabaseClient.auth.signInWithOAuth({ provider: 'google', options: { redirectTo } });
    if (error) throw toFriendlyCloudError(error, 'No se pudo iniciar sesión con Google.');
  },

  async signOut(): Promise<void> {
    if (!supabaseClient) return;
    const { error } = await supabaseClient.auth.signOut();
    if (error) throw toFriendlyCloudError(error, 'No se pudo cerrar sesión.');
  },

  async getLastBackupDate(uid: string): Promise<string | null> {
    if (!supabaseClient) return null;
    const { data, error } = await supabaseClient.storage.from(BUCKET).list(uid, { limit: 10 });
    if (error || !data) return null;
    const file = data.find((item) => item.name === 'backup.json');
    return file?.updated_at ?? file?.created_at ?? null;
  },

  async uploadBackup(uid: string): Promise<void> {
    if (!supabaseClient) throw new Error('El respaldo en la nube no está configurado.');
    const payload = JSON.stringify(localBackupSource.exportBackup());
    const blob = new Blob([payload], { type: 'application/json' });
    if (blob.size > MAX_BACKUP_BYTES) throw new Error('El respaldo supera el límite de 5 MB.');
    const { error } = await supabaseClient.storage.from(BUCKET).upload(backupPath(uid), blob, {
      contentType: 'application/json',
      upsert: true,
    });
    if (error) throw toFriendlyCloudError(error, 'No se pudo subir el respaldo a la nube.');
  },

  async restoreBackup(uid: string): Promise<number> {
    if (!supabaseClient) throw new Error('El respaldo en la nube no está configurado.');
    const { data, error } = await supabaseClient.storage.from(BUCKET).download(backupPath(uid));
    if (error || !data) throw toFriendlyCloudError(error, 'No se encontró un respaldo en la nube.');
    const raw = JSON.parse(await data.text()) as unknown;
    return localBackupSource.mergeBackup(raw);
  },

  async restoreIfDeviceEmpty(uid: string): Promise<boolean> {
    if (hasLocalStudyData()) return false;
    try {
      const applied = await this.restoreBackup(uid);
      return applied > 0;
    } catch {
      return false;
    }
  },

  async deleteAccount(): Promise<void> {
    if (!supabaseClient) throw new Error('El respaldo en la nube no está configurado.');
    const { error } = await supabaseClient.functions.invoke('delete-account', { method: 'POST' });
    if (error) throw toFriendlyCloudError(error, 'No se pudo eliminar la cuenta en este momento.');
    await supabaseClient.auth.signOut().catch(() => undefined);
  },
};
