import { useCallback, useEffect, useState } from 'react';
import type { ProjectorPayload } from '../../../../core/realtime/projector_channel';
import { jaIdealsSource } from '../../data/sources/ja_ideals_source';
import { resolveIdealText, type JaCategoryId, type JaDivision, type JaIdealGroup, type JaIdealsPrefs, type JaVideoMode, type JaVideoPref } from '../../domain/entities/JaIdeal';

// Resuelve el ID de video según enlace personalizado o modo cantado/pista
export const resolveGroupVideoId = (group: JaIdealGroup, pref?: JaVideoPref, overrideMode?: JaVideoMode): string => {
  const activeMode = overrideMode ?? pref?.mode ?? 'cantado';
  if (activeMode === 'pista') return pref?.trackVideoId || group.defaultTrackVideoId || '';
  return pref?.videoId || group.defaultVideoId || '';
};

// Hook canónico para ideales JA, filtros multi-selección y lista de proyección
export function useJaIdeals() {
  const [data, setData] = useState<JaIdealGroup[]>([]);
  const [prefs, setPrefs] = useState<JaIdealsPrefs>(() => jaIdealsSource.getPrefs());
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let isMounted = true;
    Promise.resolve().then(async () => {
      setIsLoading(true);
      setError(null);
      try {
        const groups = await jaIdealsSource.getGroups();
        if (isMounted) setData(groups);
      } catch (err) {
        if (isMounted) setError(err instanceof Error ? err.message : 'No se pudieron cargar los ideales JA.');
      } finally { if (isMounted) setIsLoading(false); }
    });
    return () => { isMounted = false; };
  }, []);

  const updatePrefs = useCallback((updater: (prev: JaIdealsPrefs) => JaIdealsPrefs) => {
    setPrefs((prev) => jaIdealsSource.savePrefs(updater(prev)));
  }, []);

  const setDivision = useCallback((division: JaDivision) => updatePrefs((prev) => ({ ...prev, division })), [updatePrefs]);

  const toggleCategory = useCallback((id: JaCategoryId) => {
    updatePrefs((prev) => {
      const exists = prev.selectedIds.includes(id);
      const selectedIds = exists ? prev.selectedIds.filter((item) => item !== id) : [...prev.selectedIds, id];
      return { ...prev, selectedIds };
    });
  }, [updatePrefs]);

  const reorderCategory = useCallback((fromId: JaCategoryId, toId: JaCategoryId) => {
    if (fromId === toId) return;
    updatePrefs((prev) => {
      const next = [...prev.order];
      const fromIdx = next.indexOf(fromId);
      const toIdx = next.indexOf(toId);
      if (fromIdx < 0 || toIdx < 0) return prev;
      next.splice(fromIdx, 1);
      next.splice(toIdx, 0, fromId);
      return { ...prev, order: next };
    });
  }, [updatePrefs]);

  const setVideoPref = useCallback((id: JaCategoryId, enabled: boolean, videoId?: string, mode?: JaVideoMode, trackVideoId?: string) => {
    updatePrefs((prev) => {
      const current = prev.videos[id] ?? { enabled: false, videoId: '', trackVideoId: '', mode: 'cantado' as JaVideoMode };
      return {
        ...prev,
        videos: {
          ...prev.videos,
          [id]: {
            enabled,
            videoId: videoId ?? current.videoId,
            trackVideoId: trackVideoId ?? current.trackVideoId ?? '',
            mode: mode ?? current.mode ?? 'cantado',
          },
        },
      };
    });
  }, [updatePrefs]);

  const orderedGroups = [...data].sort((a, b) => prefs.order.indexOf(a.id) - prefs.order.indexOf(b.id));

  const buildSlides = useCallback((): Omit<ProjectorPayload, 'slides'>[] => {
    const activeGroups = orderedGroups.filter((group) => prefs.selectedIds.includes(group.id));
    const slides: Omit<ProjectorPayload, 'slides'>[] = [];
    for (const group of activeGroups) {
      const bgSrc = group.bgImage || undefined;
      slides.push({ type: 'theme-cover', title: group.title, coverSrc: group.cover, bgSrc, bgColor: group.bgColor });
      for (const item of group.items) {
        const text = resolveIdealText(item, prefs.division);
        if (!text) continue;
        if (group.id === 'biblia') slides.push({ type: 'verse', content: text, reference: group.title, bgSrc, bgColor: group.bgColor });
        else slides.push({ type: 'verse', title: item.label, content: text, bgSrc, bgColor: group.bgColor });
      }
      const video = prefs.videos[group.id];
      const videoId = resolveGroupVideoId(group, video);
      if (video?.enabled && videoId) {
        slides.push({ type: 'youtube-video', title: group.title, videoId });
      }
    }
    return slides;
  }, [orderedGroups, prefs]);

  const clearError = useCallback(() => setError(null), []);

  return { data: orderedGroups, prefs, isLoading, error, clearError, setDivision, toggleCategory, reorderCategory, setVideoPref, buildSlides };
}
