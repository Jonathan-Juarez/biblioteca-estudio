import { useCallback, useEffect, useRef, useState } from 'react';
import type { User } from '@supabase/supabase-js';
import { appStorage } from '../../../../core/storage/app_storage';
import { cloudBackupSource } from '../../data/sources/cloud_backup_source';
import { supabaseClient } from '../../data/sources/supabase_client';

// Hook de sesión Google y respaldo JSON privado en Supabase Storage
export function useCloudBackup(onNotify: (message: string, type?: 'success' | 'error' | 'info') => void) {
  const [user, setUser] = useState<User | null>(null);
  const [lastBackupAt, setLastBackupAt] = useState<string | null>(null);
  const [busyAction, setBusyAction] = useState<'auth' | 'upload' | 'restore' | 'delete' | null>(null);
  const checkedRestoreRef = useRef<string | null>(null);

  const refreshLastBackup = useCallback(async (uid: string) => {
    setLastBackupAt(await cloudBackupSource.getLastBackupDate(uid));
  }, []);

  useEffect(() => {
    if (!supabaseClient) return;
    let mounted = true;

    const handleSessionUser = async (nextUser: User | null, allowReload = true) => {
      if (!mounted) return;
      const scopeChanged = appStorage.setAccountScope(nextUser?.id ?? null);
      setUser(nextUser);
      if (!nextUser) {
        setLastBackupAt(null);
        if (allowReload && scopeChanged) window.location.reload();
        return;
      }
      void refreshLastBackup(nextUser.id);
      if (checkedRestoreRef.current !== nextUser.id) {
        checkedRestoreRef.current = nextUser.id;
        const restored = await cloudBackupSource.restoreIfDeviceEmpty(nextUser.id);
        if (restored && mounted) {
          onNotify('Respaldo restaurado automáticamente desde la nube.', 'success');
        }
      }
      if (allowReload && scopeChanged && mounted) window.location.reload();
    };

    void supabaseClient.auth.getUser().then(({ data }) => handleSessionUser(data.user ?? null, false));
    const { data: { subscription } } = supabaseClient.auth.onAuthStateChange((event, session) => {
      const shouldReload = event === 'SIGNED_IN' || event === 'SIGNED_OUT';
      void handleSessionUser(session?.user ?? null, shouldReload);
    });
    return () => { mounted = false; subscription.unsubscribe(); };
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
