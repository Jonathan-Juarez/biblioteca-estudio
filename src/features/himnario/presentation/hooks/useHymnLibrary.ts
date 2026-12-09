import { useCallback, useEffect, useState } from 'react';
import type { Hymn } from '../../domain/entities/Hymn';
import { HymnUseCases } from '../../domain/usecases/HymnUseCases';
import { HymnRepositoryImpl } from '../../data/repositories/hymn_repository_impl';

const useCases = HymnUseCases(new HymnRepositoryImpl());

export function useHymnLibrary() {
  const [data, setData] = useState<Hymn[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let isMounted = true;
    Promise.resolve().then(async () => {
      setIsLoading(true);
      setError(null);
      try {
        const hymns = await useCases.getHymns();
        if (isMounted) setData(hymns);
      } catch (err) {
        if (isMounted) setError(err instanceof Error ? err.message : 'Error al cargar los himnos');
      } finally {
        if (isMounted) setIsLoading(false);
      }
    });
    return () => { isMounted = false; };
  }, []);

  const getVideoSelection = useCallback(async (hymnNum: number) => {
    setError(null);
    try { return await useCases.getVideoSelection(hymnNum); }
    catch (err) { setError(err instanceof Error ? err.message : 'Error al cargar el video'); throw err; }
  }, []);

  const saveVideoSelection = useCallback((hymnNum: number, value: string) => {
    setError(null);
    try { useCases.saveVideoSelection(hymnNum, value); }
    catch (err) { setError(err instanceof Error ? err.message : 'Error al guardar el video'); throw err; }
  }, []);

  const resetVideoSelection = useCallback(async (hymnNum: number) => {
    setError(null);
    try { return await useCases.resetVideoSelection(hymnNum); }
    catch (err) { setError(err instanceof Error ? err.message : 'Error al restablecer el video'); throw err; }
  }, []);

  return { data, isLoading, error, getVideoSelection, saveVideoSelection, resetVideoSelection };
}
