import { useCallback, useEffect, useState } from 'react';
import { localBackupBus } from '../../../backup/data/sources/local_backup_source';
import { DEFAULT_SETTINGS, type AppSettings } from '../../domain/entities/AppSettings';
import { SettingsUseCases } from '../../domain/usecases/SettingsUseCases';
import { SettingsRepositoryImpl } from '../../data/repositories/settings_repository_impl';

const useCases = SettingsUseCases(new SettingsRepositoryImpl());

// Hook canónico para gestionar preferencias globales
export function useSettings() {
  const [data, setData] = useState<AppSettings>(DEFAULT_SETTINGS);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadSettings = useCallback(async () => {
    setIsLoading(true);
    setError(null);
    try { return await useCases.getSettings(); }
    catch (err) { setError(err instanceof Error ? err.message : 'Error al cargar configuración'); return DEFAULT_SETTINGS; }
    finally { setIsLoading(false); }
  }, []);

  useEffect(() => {
    let isMounted = true;
    Promise.resolve().then(() => loadSettings()).then((res) => { if (isMounted) setData(res); });
    const unsubscribe = localBackupBus.subscribe((namespace) => {
      if (namespace === 'settings') void loadSettings().then((settings) => { if (isMounted) setData(settings); });
    });
    return () => { isMounted = false; unsubscribe(); };
  }, [loadSettings]);

  const updateSettings = useCallback(async (patch: Partial<AppSettings>) => {
    setIsLoading(true);
    setError(null);
    try {
      const updated = await useCases.saveSettings({ ...data, ...patch });
      setData(updated);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Error al guardar configuración');
    } finally { setIsLoading(false); }
  }, [data]);

  return { data, isLoading, error, updateSettings };
}
