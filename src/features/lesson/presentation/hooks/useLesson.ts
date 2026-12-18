import { useCallback, useEffect, useState } from 'react';
import type { LessonDayContent, LessonDaySummary, LessonSummary, Quarterly } from '../../domain/entities/Lesson';
import { LessonUseCases } from '../../domain/usecases/LessonUseCases';
import { LessonRepositoryImpl } from '../../data/repositories/lesson_repository_impl';
import { lessonLocalSource } from '../../data/sources/lesson_local_source';
import { lessonRemoteSource } from '../../data/sources/lesson_remote_source';

export interface LessonDataState {
  quarterlies: Quarterly[];
  lessons: LessonSummary[];
  days: LessonDaySummary[];
  dayContent: LessonDayContent | null;
  selectedQuarterly: string;
  selectedLesson: string;
  selectedDay: string;
}

const INITIAL_DATA: LessonDataState = {
  quarterlies: [],
  lessons: [],
  days: [],
  dayContent: null,
  selectedQuarterly: '',
  selectedLesson: '',
  selectedDay: '',
};

const useCases = LessonUseCases(new LessonRepositoryImpl());

// Hook canónico para Escuela Sabática
export function useLesson() {
  const [data, setData] = useState<LessonDataState>(INITIAL_DATA);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [notes, setNotes] = useState<Record<string, string>>(() => lessonLocalSource.getNotes());
  const [downloadedQuarterlies, setDownloadedQuarterlies] = useState<string[]>(() => lessonRemoteSource.getDownloadedQuarterlies());
  const [downloadingId, setDownloadingId] = useState<string | null>(null);
  const [downloadProgress, setDownloadProgress] = useState(0);

  const loadDay = useCallback(async (qId: string, lId: string, dId: string) => {
    setIsLoading(true);
    setError(null);
    try {
      const dayContent = await useCases.getDayContent(qId, lId, dId);
      setData((prev) => ({ ...prev, dayContent, selectedQuarterly: qId, selectedLesson: lId, selectedDay: dId }));
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Error al cargar día de lección');
    } finally { setIsLoading(false); }
  }, []);

  const selectLesson = useCallback(async (qId: string, lId: string) => {
    setIsLoading(true);
    setError(null);
    try {
      const days = await useCases.getDays(qId, lId);
      const firstDay = days[0]?.id ?? '';
      const dayContent = firstDay ? await useCases.getDayContent(qId, lId, firstDay) : null;
      setData((prev) => ({ ...prev, days, dayContent, selectedQuarterly: qId, selectedLesson: lId, selectedDay: firstDay }));
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Error al cargar lección');
    } finally { setIsLoading(false); }
  }, []);

  const selectQuarterly = useCallback(async (qId: string) => {
    setIsLoading(true);
    setError(null);
    try {
      const lessons = await useCases.getLessons(qId);
      const firstLesson = lessons[0]?.id ?? '';
      const days = firstLesson ? await useCases.getDays(qId, firstLesson) : [];
      const firstDay = days[0]?.id ?? '';
      const dayContent = firstDay ? await useCases.getDayContent(qId, firstLesson, firstDay) : null;
      setData((prev) => ({ ...prev, lessons, days, dayContent, selectedQuarterly: qId, selectedLesson: firstLesson, selectedDay: firstDay }));
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Error al cargar trimestre');
    } finally { setIsLoading(false); }
  }, []);

  useEffect(() => {
    let isMounted = true;
    Promise.resolve().then(async () => {
      setIsLoading(true);
      setError(null);
      try {
        const quarterlies = await useCases.getQuarterlies();
        const now = new Date();
        const qNum = Math.floor(now.getMonth() / 3) + 1;
        const targetId = `${now.getFullYear()}-0${qNum}`;
        const activeQ = quarterlies.find((q) => q.id === targetId) ?? quarterlies.find((q) => q.id.startsWith(String(now.getFullYear()))) ?? quarterlies[0];
        const qId = activeQ?.id ?? '';
        const lessons = qId ? await useCases.getLessons(qId) : [];
        const todayIso = now.toISOString().slice(0, 10);
        const parseDate = (d: string) => { const [dd, mm, yyyy] = d.split('/'); return yyyy ? `${yyyy}-${mm}-${dd}` : d; };
        const activeLesson = lessons.find((l) => parseDate(l.startDate) <= todayIso && todayIso <= parseDate(l.endDate)) ?? lessons[0];
        const lId = activeLesson?.id ?? '';
        const days = lId ? await useCases.getDays(qId, lId) : [];
        const activeDay = days.find((d) => parseDate(d.date) === todayIso) ?? days[0];
        const dId = activeDay?.id ?? '';
        const dayContent = dId ? await useCases.getDayContent(qId, lId, dId) : null;
        if (isMounted) setData({ quarterlies, lessons, days, dayContent, selectedQuarterly: qId, selectedLesson: lId, selectedDay: dId });
      } catch (err) {
        if (isMounted) setError(err instanceof Error ? err.message : 'Error al cargar Escuela Sabática');
      } finally { if (isMounted) setIsLoading(false); }
    });
    return () => { isMounted = false; };
  }, []);

  const saveNote = useCallback((noteKey: string, text: string) => {
    setNotes((prev) => ({ ...prev, [noteKey]: text }));
    lessonLocalSource.saveNote(noteKey, text);
  }, []);

  const downloadQuarterly = useCallback(async (qId: string, onProgress?: (pct: number) => void): Promise<void> => {
    if (downloadingId) return;
    setDownloadingId(qId);
    setDownloadProgress(0);
    setError(null);
    try {
      await lessonRemoteSource.downloadQuarterly(qId, (pct) => {
        setDownloadProgress(pct);
        onProgress?.(pct);
      });
      setDownloadedQuarterlies(lessonRemoteSource.getDownloadedQuarterlies());
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'No se pudo descargar el trimestre.';
      setError(msg);
      throw new Error(msg, { cause: err });
    } finally {
      setDownloadingId(null);
      setDownloadProgress(0);
    }
  }, [downloadingId]);

  const removeQuarterly = useCallback(async (qId: string): Promise<void> => {
    await lessonRemoteSource.removeQuarterly(qId);
    setDownloadedQuarterlies(lessonRemoteSource.getDownloadedQuarterlies());
  }, []);

  const clearError = useCallback(() => setError(null), []);

  return { data, isLoading, error, clearError, notes, saveNote, downloadedQuarterlies, downloadingId, downloadProgress, downloadQuarterly, removeQuarterly, selectQuarterly, selectLesson, selectDay: (dId: string) => loadDay(data.selectedQuarterly, data.selectedLesson, dId) };
}
