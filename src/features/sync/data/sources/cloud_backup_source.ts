import { appStorage, STUDY_DATA_CHANGED_EVENT } from '../../../../core/storage/app_storage';
import { localBackupSource } from '../../../backup/data/sources/local_backup_source';
import { supabaseClient } from './supabase_client';

const BUCKET = 'backups';
const MAX_BACKUP_BYTES = 5 * 1024 * 1024;
const COOLDOWN_MS = 15 * 60 * 1000;
const DEBOUNCE_MS = 60 * 1000;
const SYNC_META_KEY = 'be_cloud_sync_meta';
export const CLOUD_SYNC_UPDATED_EVENT = 'be-cloud-sync-updated';
const backupPath = (uid: string) => `${uid}/backup.json`;

interface SyncMeta {
  uid: string;
  fingerprint: string;
  uploadedAt: number;
  remoteUpdatedAt: string | null;
}

function readSyncMeta(uid: string): SyncMeta | null {
  const all = appStorage.getJson<Record<string, SyncMeta>>(SYNC_META_KEY, {});
  return all[uid] ?? null;
}

function writeSyncMeta(meta: SyncMeta): void {
  const all = appStorage.getJson<Record<string, SyncMeta>>(SYNC_META_KEY, {});
  appStorage.setJson(SYNC_META_KEY, { ...all, [meta.uid]: meta });
}

function emitCloudSyncUpdated(remoteUpdatedAt: string | null): void {
  if (typeof window === 'undefined') return;
  window.dispatchEvent(new CustomEvent(CLOUD_SYNC_UPDATED_EVENT, { detail: { remoteUpdatedAt } }));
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

// Cuenta si el dispositivo tiene datos de estudio propios (incluyendo posiciones y Lemas)
function hasLocalStudyData(): boolean {
  const backup = localBackupSource.exportBackup();
  const dataKeys = ['lesson_notes', 'fe_jesus_notes', 'highlights', 'themes', 'studied_chapters', 'material_custom', 'material_categories', 'reading_positions', 'ja_ideals_prefs', 'hymn_video_overrides'] as const;
  return dataKeys.some((ns) => (backup.records[ns]?.length ?? 0) > 0);
}

function getBackupPayloadAndFingerprint(): { payload: string; fingerprint: string } {
  const backup = localBackupSource.exportBackup();
  const fingerprint = JSON.stringify(backup.records);
  return { payload: JSON.stringify(backup), fingerprint };
}

// Fuente de respaldo JSON privado en Supabase Storage sin re-descargar subidas propias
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

    const remoteUpdatedAt = await this.getLastBackupDate(uid);
    writeSyncMeta({ uid, fingerprint, uploadedAt: Date.now(), remoteUpdatedAt });
    emitCloudSyncUpdated(remoteUpdatedAt);
    return 'uploaded';
  },

  async restoreBackup(uid: string, knownRemoteUpdatedAt?: string | null): Promise<number> {
    if (!supabaseClient) throw new Error('El respaldo en la nube no está configurado.');
    const { data, error } = await supabaseClient.storage.from(BUCKET).download(backupPath(uid));
    if (error || !data) throw toFriendlyCloudError(error, 'No se encontró un respaldo en la nube.');
    const raw = JSON.parse(await data.text()) as unknown;
    const applied = localBackupSource.mergeBackup(raw);
    const remoteUpdatedAt = knownRemoteUpdatedAt ?? await this.getLastBackupDate(uid);
    const { fingerprint } = getBackupPayloadAndFingerprint();
    // uploadedAt en 0 para no bloquear con cooldown local la primera subida real tras restaurar
    writeSyncMeta({ uid, fingerprint, uploadedAt: 0, remoteUpdatedAt });
    emitCloudSyncUpdated(remoteUpdatedAt);
    return applied;
  },

  // Descarga y fusiona solo si el archivo del servidor fue actualizado por OTRO dispositivo
  async syncFromCloudIfNewer(uid: string): Promise<{ updated: boolean; applied: number; remoteUpdatedAt: string | null }> {
    const remoteUpdatedAt = await this.getLastBackupDate(uid);
    if (!remoteUpdatedAt) return { updated: false, applied: 0, remoteUpdatedAt: null };
    const prev = readSyncMeta(uid);
    if (prev?.remoteUpdatedAt === remoteUpdatedAt) return { updated: false, applied: 0, remoteUpdatedAt };
    const applied = await this.restoreBackup(uid, remoteUpdatedAt);
    return { updated: true, applied, remoteUpdatedAt };
  },

  async deleteAccount(): Promise<void> {
    if (!supabaseClient) throw new Error('El respaldo en la nube no está configurado.');
    const { error } = await supabaseClient.functions.invoke('delete-account', { method: 'POST' });
    if (error) throw toFriendlyCloudError(error, 'No se pudo eliminar la cuenta en este momento.');
    appStorage.setAccountScope(null);
    await supabaseClient.auth.signOut().catch(() => undefined);
  },

  // Sincronización automática: baja cambios de otro dispositivo y sube cambios propios (1 min debounce / 15 min cooldown)
  startAutoSync(): () => void {
    if (!supabaseClient) return () => {};
    let timerId: number | null = null;
    let inFlight = false;

    const tryPull = async () => {
      if (inFlight || !navigator.onLine || !supabaseClient) return;
      const { data } = await supabaseClient.auth.getSession();
      const uid = data.session?.user?.id;
      if (!uid) return;
      appStorage.setAccountScope(uid);
      inFlight = true;
      try {
        const result = await this.syncFromCloudIfNewer(uid);
        if (result.updated && result.applied > 0) window.location.reload();
      }
      catch { /* Silencioso en segundo plano */ }
      finally { inFlight = false; }
    };

    const tryPush = async () => {
      if (inFlight || !navigator.onLine || !supabaseClient) return;
      const { data } = await supabaseClient.auth.getSession();
      const uid = data.session?.user?.id;
      if (!uid) return;
      appStorage.setAccountScope(uid);
      if (!hasLocalStudyData()) return;

      const prev = readSyncMeta(uid);
      const { fingerprint } = getBackupPayloadAndFingerprint();
      if (prev?.fingerprint === fingerprint) return;

      const elapsed = prev?.uploadedAt ? Date.now() - prev.uploadedAt : COOLDOWN_MS;
      if (elapsed < COOLDOWN_MS) {
        if (timerId !== null) window.clearTimeout(timerId);
        timerId = window.setTimeout(() => { void tryPush(); }, COOLDOWN_MS - elapsed + 1000);
        return;
      }

      inFlight = true;
      try { await this.uploadBackup(uid); }
      catch { /* Silencioso en segundo plano; el siguiente intento respeta cooldown */ }
      finally { inFlight = false; }
    };

    const schedulePush = () => {
      if (timerId !== null) window.clearTimeout(timerId);
      timerId = window.setTimeout(() => { void tryPush(); }, DEBOUNCE_MS);
    };

    const onOnline = () => { void tryPull().then(() => schedulePush()); };

    window.addEventListener(STUDY_DATA_CHANGED_EVENT, schedulePush);
    window.addEventListener('online', onOnline);
    void tryPull().then(() => schedulePush());
    return () => {
      if (timerId !== null) window.clearTimeout(timerId);
      window.removeEventListener(STUDY_DATA_CHANGED_EVENT, schedulePush);
      window.removeEventListener('online', onOnline);
    };
  },
};
