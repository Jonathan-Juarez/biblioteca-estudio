import { appStorage, STUDY_DATA_CHANGED_EVENT } from '../../../../core/storage/app_storage';
import { localBackupSource } from '../../../backup/data/sources/local_backup_source';
import { supabaseClient } from './supabase_client';

const BUCKET = 'backups';
const MAX_BACKUP_BYTES = 5 * 1024 * 1024;
const COOLDOWN_MS = 15 * 60 * 1000;
const DEBOUNCE_MS = 60 * 1000;
const SYNC_META_KEY = 'be_cloud_sync_meta';
const backupPath = (uid: string) => `${uid}/backup.json`;

interface SyncMeta {
  uid: string;
  fingerprint: string;
  uploadedAt: number;
}

function readSyncMeta(uid: string): SyncMeta | null {
  const all = appStorage.getJson<Record<string, SyncMeta>>(SYNC_META_KEY, {});
  return all[uid] ?? null;
}

function writeSyncMeta(meta: SyncMeta): void {
  const all = appStorage.getJson<Record<string, SyncMeta>>(SYNC_META_KEY, {});
  appStorage.setJson(SYNC_META_KEY, { ...all, [meta.uid]: meta });
}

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

function getBackupPayloadAndFingerprint(): { payload: string; fingerprint: string } {
  const backup = localBackupSource.exportBackup();
  const fingerprint = JSON.stringify(backup.records);
  return { payload: JSON.stringify(backup), fingerprint };
}

// Fuente de respaldo JSON privado en Supabase Storage con auto-respaldo ligero cada 15 min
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

  async uploadBackup(uid: string, force = false): Promise<'uploaded' | 'unchanged'> {
    if (!supabaseClient) throw new Error('El respaldo en la nube no está configurado.');
    const { payload, fingerprint } = getBackupPayloadAndFingerprint();
    const prev = readSyncMeta(uid);
    if (!force && prev?.fingerprint === fingerprint) return 'unchanged';

    const blob = new Blob([payload], { type: 'application/json' });
    if (blob.size > MAX_BACKUP_BYTES) throw new Error('El respaldo supera el límite de 5 MB.');
    const { error } = await supabaseClient.storage.from(BUCKET).upload(backupPath(uid), blob, {
      contentType: 'application/json',
      upsert: true,
    });
    if (error) throw toFriendlyCloudError(error, 'No se pudo subir el respaldo a la nube.');
    writeSyncMeta({ uid, fingerprint, uploadedAt: Date.now() });
    return 'uploaded';
  },

  async restoreBackup(uid: string): Promise<number> {
    if (!supabaseClient) throw new Error('El respaldo en la nube no está configurado.');
    const { data, error } = await supabaseClient.storage.from(BUCKET).download(backupPath(uid));
    if (error || !data) throw toFriendlyCloudError(error, 'No se encontró un respaldo en la nube.');
    const raw = JSON.parse(await data.text()) as unknown;
    const applied = localBackupSource.mergeBackup(raw);
    const { fingerprint } = getBackupPayloadAndFingerprint();
    // uploadedAt en 0 para no bloquear con cooldown local la primera subida real tras restaurar
    writeSyncMeta({ uid, fingerprint, uploadedAt: 0 });
    return applied;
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
    appStorage.setAccountScope(null);
    await supabaseClient.auth.signOut().catch(() => undefined);
  },

  // Respaldo automático silencioso: solo sube si hay sesión, hubo cambios y pasaron 15 minutos
  startAutoSync(): () => void {
    if (!supabaseClient) return () => {};
    let timerId: number | null = null;
    let inFlight = false;

    const trySync = async () => {
      if (inFlight || !navigator.onLine || !supabaseClient) return;
      const { data } = await supabaseClient.auth.getSession();
      const uid = data.session?.user?.id;
      if (!uid) return;
      appStorage.setAccountScope(uid);
      if (!hasLocalStudyData()) return;

      const prev = readSyncMeta(uid);
      const { fingerprint } = getBackupPayloadAndFingerprint();
      if (prev?.fingerprint === fingerprint) return;

      const elapsed = prev ? Date.now() - prev.uploadedAt : COOLDOWN_MS;
      if (elapsed < COOLDOWN_MS) {
        if (timerId !== null) window.clearTimeout(timerId);
        timerId = window.setTimeout(() => { void trySync(); }, COOLDOWN_MS - elapsed + 1000);
        return;
      }

      inFlight = true;
      try { await this.uploadBackup(uid); }
      catch { /* Silencioso en segundo plano; el siguiente intento respeta cooldown */ }
      finally { inFlight = false; }
    };

    const schedule = () => {
      if (timerId !== null) window.clearTimeout(timerId);
      timerId = window.setTimeout(() => { void trySync(); }, DEBOUNCE_MS);
    };

    window.addEventListener(STUDY_DATA_CHANGED_EVENT, schedule);
    window.addEventListener('online', schedule);
    schedule();
    return () => {
      if (timerId !== null) window.clearTimeout(timerId);
      window.removeEventListener(STUDY_DATA_CHANGED_EVENT, schedule);
      window.removeEventListener('online', schedule);
    };
  },
};
