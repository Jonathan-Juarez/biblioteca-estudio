import { useCallback, useEffect, useRef, useState } from 'react';
import type { User } from '@supabase/supabase-js';
import { appStorage } from '../../../../core/storage/app_storage';
import { CLOUD_SYNC_UPDATED_EVENT, cloudBackupSource } from '../../data/sources/cloud_backup_source';
import { supabaseClient } from '../../data/sources/supabase_client';

// Hook de sesión Google y respaldo JSON privado en Supabase Storage
export function useCloudBackup(onNotify: (message: string, type?: 'success' | 'error' | 'info') => void) {
  const [user, setUser] = useState<User | null>(null);
  const [lastBackupAt, setLastBackupAt] = useState<string | null>(null);
  const [busyAction, setBusyAction] = useState<'auth' | 'upload' | 'restore' | 'delete' | null>(null);
  const checkedSyncRef = useRef<string | null>(null);

  const refreshLastBackup = useCallback(async (uid: string) => {
    setLastBackupAt(await cloudBackupSource.getLastBackupDate(uid));
  }, []);

  useEffect(() => {
    if (!supabaseClient) return;
    let mounted = true;

    const onSyncUpdated = (event: Event) => {
      const remoteUpdatedAt = (event as CustomEvent<{ remoteUpdatedAt: string | null }>).detail?.remoteUpdatedAt;
      if (mounted && remoteUpdatedAt) setLastBackupAt(remoteUpdatedAt);
    };
    window.addEventListener(CLOUD_SYNC_UPDATED_EVENT, onSyncUpdated);

    const handleSessionUser = async (nextUser: User | null, allowReload = true) => {
      if (!mounted) return;
      const scopeChanged = appStorage.setAccountScope(nextUser?.id ?? null);
      setUser(nextUser);
      if (!nextUser) {
        setLastBackupAt(null);
        if (allowReload && scopeChanged) window.location.reload();
        return;
      }
      if (checkedSyncRef.current !== nextUser.id) {
        checkedSyncRef.current = nextUser.id;
        try {
          const result = await cloudBackupSource.syncFromCloudIfNewer(nextUser.id);
          if (mounted) setLastBackupAt(result.remoteUpdatedAt);
          if (result.updated && result.applied > 0 && mounted) {
            onNotify('Cambios sincronizados desde la nube.', 'success');
          }
        } catch {
          void refreshLastBackup(nextUser.id);
        }
      } else {
        void refreshLastBackup(nextUser.id);
      }
      if (allowReload && scopeChanged && mounted) window.location.reload();
    };

    void supabaseClient.auth.getUser().then(({ data }) => handleSessionUser(data.user ?? null, false));
    const { data: { subscription } } = supabaseClient.auth.onAuthStateChange((event, session) => {
      const shouldReload = event === 'SIGNED_IN' || event === 'SIGNED_OUT';
      void handleSessionUser(session?.user ?? null, shouldReload);
    });
    return () => {
      mounted = false;
      window.removeEventListener(CLOUD_SYNC_UPDATED_EVENT, onSyncUpdated);
      subscription.unsubscribe();
    };
  }, [onNotify, refreshLastBackup]);

  const signInWithGoogle = useCallback(async () => {
    setBusyAction('auth');
    try {
      await cloudBackupSource.signInWithGoogle();
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'No se pudo iniciar sesión con Google.', 'error');
      setBusyAction(null);
    }
  }, [onNotify]);

  const signOut = useCallback(async () => {
    setBusyAction('auth');
    try {
      await cloudBackupSource.signOut();
      onNotify('Sesión cerrada.', 'info');
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'No se pudo cerrar sesión.', 'error');
    } finally { setBusyAction(null); }
  }, [onNotify]);

  const uploadBackup = useCallback(async () => {
    if (!user) return;
    setBusyAction('upload');
    try {
      const result = await cloudBackupSource.uploadBackup(user.id);
      await refreshLastBackup(user.id);
      onNotify(result === 'unchanged' ? 'Tu respaldo en la nube ya está al día.' : 'Respaldo guardado en la nube.', 'success');
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'No se pudo subir el respaldo.', 'error');
    } finally { setBusyAction(null); }
  }, [onNotify, refreshLastBackup, user]);

  const restoreBackup = useCallback(async () => {
    if (!user) return;
    setBusyAction('restore');
    try {
      const applied = await cloudBackupSource.restoreBackup(user.id);
      onNotify(applied > 0 ? 'Respaldo restaurado desde la nube.' : 'Tus datos locales ya estaban actualizados.', 'success');
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'No se pudo restaurar el respaldo.', 'error');
    } finally { setBusyAction(null); }
  }, [onNotify, user]);

  const deleteAccount = useCallback(async () => {
    if (!user) return;
    setBusyAction('delete');
    try {
      await cloudBackupSource.deleteAccount();
      onNotify('Cuenta y respaldo en la nube eliminados.', 'info');
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'No se pudo eliminar la cuenta.', 'error');
    } finally { setBusyAction(null); }
  }, [onNotify, user]);

  return {
    isConfigured: cloudBackupSource.isConfigured(),
    user,
    lastBackupAt,
    busyAction,
    signInWithGoogle,
    signOut,
    uploadBackup,
    restoreBackup,
    deleteAccount,
  };
}
