import { useCallback, useEffect, useState } from 'react';
import { dictionaryRemoteSource, type DictionaryEntry } from '../../data/sources/dictionary_remote_source';

// Hook canónico para consulta y búsqueda global del Diccionario Bíblico
export function useDictionary() {
  const [data, setData] = useState<DictionaryEntry[]>([]);
  const [letter, setLetter] = useState('all');
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadLetter = useCallback(async (target: string) => {
    setIsLoading(true);
    setError(null);
    setLetter(target);
    try {
      const entries = target === 'all' ? await dictionaryRemoteSource.searchAll('') : await dictionaryRemoteSource.fetchByLetter(target);
      setData(entries);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Error al cargar diccionario');
    } finally { setIsLoading(false); }
  }, []);

  const searchGlobal = useCallback(async (query: string) => {
    setIsLoading(true);
    setError(null);
    try {
      const entries = await dictionaryRemoteSource.searchAll(query);
      setData(entries);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Error al buscar en diccionario');
    } finally { setIsLoading(false); }
  }, []);

  useEffect(() => {
    let isMounted = true;
    Promise.resolve().then(async () => {
      setIsLoading(true);
      try {
        const entries = await dictionaryRemoteSource.searchAll('');
        if (isMounted) setData(entries);
      } catch (err) {
        if (isMounted) setError(err instanceof Error ? err.message : 'Error al cargar diccionario');
      } finally { if (isMounted) setIsLoading(false); }
    });
    return () => { isMounted = false; };
  }, []);

  return { data, letter, isLoading, error, loadLetter, searchGlobal };
}
