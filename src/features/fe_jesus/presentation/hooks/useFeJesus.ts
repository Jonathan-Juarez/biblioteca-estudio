import { useCallback, useEffect, useState } from 'react';
import { feJesusLocalSource, type FeJesusLesson } from '../../data/sources/fe_jesus_local_source';

// Hook canónico para el curso La Fe de Jesús y sus notas locales
export function useFeJesus() {
  const [data, setData] = useState<FeJesusLesson[]>([]);
  const [notes, setNotes] = useState<Record<string, string>>(() => feJesusLocalSource.getNotes());
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let isMounted = true;
    Promise.resolve().then(async () => {
      setIsLoading(true);
      setError(null);
      try {
        const lessons = await feJesusLocalSource.getLessons();
        if (isMounted) setData(lessons);
      } catch (err) {
        if (isMounted) setError(err instanceof Error ? err.message : 'Error al cargar las lecciones');
      } finally { if (isMounted) setIsLoading(false); }
    });
    return () => { isMounted = false; };
  }, []);

  const saveNote = useCallback((key: string, text: string) => {
    setNotes(feJesusLocalSource.saveNote(key, text));
  }, []);

  const clearError = useCallback(() => setError(null), []);

  return { data, notes, isLoading, error, saveNote, clearError };
}
