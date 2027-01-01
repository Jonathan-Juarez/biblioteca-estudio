import { useCallback, useEffect, useRef, useState } from 'react';
import { speechService } from '../../../../core/audio/speech_service';
import { projectorChannel } from '../../../../core/realtime/projector_channel';
import { getVersionBadge } from '../../../../core/utils/bible_constants';
import { validateAndResolveBibleReference } from '../../../../core/utils/bible_reference';
import { settingsLocalSource } from '../../../settings/data/sources/settings_local_source';
import type { BibleBook, BibleChapter, BibleVerse, HighlightColor, VerseHighlight } from '../../domain/entities/Bible';
import { BibleUseCases } from '../../domain/usecases/BibleUseCases';
import { bibleLocalSource, type BibleSearchHit, type RecentChapterEntry } from '../../data/sources/bible_local_source';
import { bibleOfflineSource } from '../../data/sources/bible_offline_source';
import { BibleRepositoryImpl } from '../../data/repositories/bible_repository_impl';

export interface BibleDataState {
  books: BibleBook[];
  chapterData: BibleChapter | null;
  compareVersion: string | null;
  compareChapterData: BibleChapter | null;
  highlights: Record<string, VerseHighlight>;
  recents: RecentChapterEntry[];
  searchHits: BibleSearchHit[];
  selectedBook: string;
  selectedChapter: number;
  selectedVerse: number | null;
  selectedVersion: string;
  isSpeaking: boolean;
}

const INITIAL_DATA: BibleDataState = {
  books: [],
  chapterData: null,
  compareVersion: null,
  compareChapterData: null,
  highlights: {},
  recents: [],
  searchHits: [],
  selectedBook: 'Genesis',
  selectedChapter: 1,
  selectedVerse: null,
  selectedVersion: settingsLocalSource.read().bibleVersion || 'rv1960',
  isSpeaking: false,
};

const useCases = BibleUseCases(new BibleRepositoryImpl());

// Hook canónico para lectura bíblica, comparación dual, búsqueda, subrayados, audio y proyección
export function useBible(initialBook?: string, initialChapter?: number, initialVerse: number | null = null) {
  const [{ book: resolvedBook, chapter: resolvedChapter }] = useState(() => {
    const firstRecent = bibleLocalSource.getRecents()[0];
    const savedPosition = bibleLocalSource.getPosition();
    return {
      book: initialBook ?? savedPosition?.bookFileName ?? firstRecent?.bookFileName ?? 'Genesis',
      chapter: initialChapter ?? savedPosition?.chapter ?? firstRecent?.chapter ?? 1,
    };
  });
  const [data, setData] = useState<BibleDataState>(INITIAL_DATA);
  const [studied, setStudied] = useState<string[]>(() => bibleLocalSource.getStudiedChapters());
  const [verseHintSeen, setVerseHintSeen] = useState<boolean>(() => bibleLocalSource.isVerseHintSeen());
  const [downloadedVersions, setDownloadedVersions] = useState<string[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const compareRef = useRef<string | null>(null);

  const sendVerseToProjector = useCallback((chapter: BibleChapter | null, verseNum: number | null, version: string, themeMeta?: { slideCurrent: number; slideTotal: number; themeName: string }) => {
    if (!chapter || !verseNum) return;
    const verse = chapter.verses.find((v) => v.number === verseNum);
    if (!verse) return;
    const reference = `${chapter.bookName} ${chapter.chapter}:${verse.number}`;
    projectorChannel.send({ type: 'verse', title: reference, content: verse.text, reference, versionLabel: getVersionBadge(version), ...themeMeta });
  }, []);

  const loadChapter = useCallback(async (bookFileName: string, chapter: number, version: string, targetVerse: number | null = null, syncProjector = false, themeMeta?: { slideCurrent: number; slideTotal: number; themeName: string }) => {
    setIsLoading(true);
    setError(null);
    try {
      const activeCompare = compareRef.current;
      const [chapterData, compareChapterData] = await Promise.all([
        useCases.getChapter(bookFileName, chapter, version),
        activeCompare ? useCases.getChapter(bookFileName, chapter, activeCompare) : Promise.resolve(null),
      ]);
      const recents = bibleLocalSource.addRecent({ bookFileName, bookName: chapterData.bookName, chapter });
      bibleLocalSource.savePosition({ bookFileName, chapter });
      setData((prev) => ({ ...prev, chapterData, compareChapterData, recents, selectedBook: bookFileName, selectedChapter: chapter, selectedVerse: targetVerse, selectedVersion: version, searchHits: [] }));
      if (syncProjector && targetVerse !== null) sendVerseToProjector(chapterData, targetVerse, version, themeMeta);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Error al cargar capítulo');
    } finally { setIsLoading(false); }
  }, [sendVerseToProjector]);

  useEffect(() => {
    let isMounted = true;
    const defaultVersion = settingsLocalSource.read().bibleVersion || 'rv1960';
    Promise.resolve().then(async () => {
      setIsLoading(true);
      setError(null);
      try {
        const [books, highlights, chapterData, offline] = await Promise.all([
          useCases.getBooks(),
          useCases.getHighlights(),
          useCases.getChapter(resolvedBook, resolvedChapter, defaultVersion),
          bibleOfflineSource.listDownloaded(),
        ]);
        const recents = bibleLocalSource.addRecent({ bookFileName: resolvedBook, bookName: chapterData.bookName, chapter: resolvedChapter });
        bibleLocalSource.savePosition({ bookFileName: resolvedBook, chapter: resolvedChapter });
        if (isMounted) {
          setDownloadedVersions(offline);
          setData({ books, highlights, recents, searchHits: [], chapterData, compareVersion: null, compareChapterData: null, selectedBook: resolvedBook, selectedChapter: resolvedChapter, selectedVerse: initialVerse, selectedVersion: defaultVersion, isSpeaking: false });
        }
      } catch (err) {
        if (isMounted) setError(err instanceof Error ? err.message : 'Error al inicializar Biblia');
      } finally { if (isMounted) setIsLoading(false); }
    });
    return () => { isMounted = false; speechService.stop(); };
  }, [resolvedBook, resolvedChapter, initialVerse]);

  const selectBook = useCallback((bookFileName: string) => loadChapter(bookFileName, 1, data.selectedVersion, null), [data.selectedVersion, loadChapter]);
  const selectChapter = useCallback((chapter: number, syncProjector = false) => loadChapter(data.selectedBook, chapter, data.selectedVersion, null, syncProjector), [data.selectedBook, data.selectedVersion, loadChapter]);
  const selectVersion = useCallback((version: string) => loadChapter(data.selectedBook, data.selectedChapter, version, data.selectedVerse, data.selectedVerse !== null), [data.selectedBook, data.selectedChapter, data.selectedVerse, loadChapter]);

  const setCompareVersion = useCallback(async (version: string | null) => {
    compareRef.current = version;
    if (!version) {
      setData((prev) => ({ ...prev, compareVersion: null, compareChapterData: null }));
      return;
    }
    setIsLoading(true);
    setError(null);
    try {
      const compareChapterData = await useCases.getChapter(data.selectedBook, data.selectedChapter, version);
      setData((prev) => ({ ...prev, compareVersion: version, compareChapterData }));
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Error al cargar versión comparada');
    } finally { setIsLoading(false); }
  }, [data.selectedBook, data.selectedChapter]);

  const searchBible = useCallback(async (query: string) => {
    const q = query.trim();
    if (!q) {
      setError(null);
      setData((prev) => ({ ...prev, searchHits: [] }));
      return;
    }
    setIsLoading(true);
    setError(null);
    setData((prev) => ({ ...prev, searchHits: [] }));
    try {
      const res = await validateAndResolveBibleReference(q, data.selectedVersion);
      if (res.isReferenceSyntax) {
        if (res.error) { setError(res.error); return; }
        if (res.reference) {
          await loadChapter(res.reference.bookFileName, res.reference.chapter, data.selectedVersion, res.targetVerse ?? null, true);
          return;
        }
      }
      const hits = await bibleLocalSource.searchText(q, data.selectedVersion);
      if (hits.length === 0) setError('No se encontraron versículos para esa búsqueda.');
      setData((prev) => ({ ...prev, searchHits: hits }));
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Error al buscar en la Biblia');
    } finally { setIsLoading(false); }
  }, [data.selectedVersion, loadChapter]);

  const selectVerse = useCallback((verseNumber: number | null, syncProjector = true) => {
    setData((prev) => ({ ...prev, selectedVerse: verseNumber }));
    if (syncProjector && verseNumber !== null) sendVerseToProjector(data.chapterData, verseNumber, data.selectedVersion);
  }, [data.chapterData, data.selectedVersion, sendVerseToProjector]);

  const toggleStudiedChapter = useCallback((key: string) => {
    setStudied(bibleLocalSource.toggleStudiedChapter(key));
  }, []);

  const toggleHighlight = useCallback(async (verseNumber: number, color: HighlightColor | null) => {
    const key = `${data.selectedBook}_${data.selectedChapter}_${verseNumber}`;
    const existing = data.highlights[key];
    try {
      let highlights: Record<string, VerseHighlight>;
      if (color === null) {
        highlights = existing?.note
          ? await useCases.saveHighlight({ key, note: existing.note })
          : await useCases.removeHighlight(key);
      } else {
        highlights = existing?.color === color && !existing.note
          ? await useCases.removeHighlight(key)
          : await useCases.saveHighlight({ key, color, note: existing?.note });
      }
      setData((prev) => ({ ...prev, highlights }));
    } catch (err) { setError(err instanceof Error ? err.message : 'Error al guardar subrayado'); }
  }, [data.selectedBook, data.selectedChapter, data.highlights]);

  const removeHighlightEntry = useCallback(async (key: string, onlyNote = false) => {
    const existing = data.highlights[key];
    if (!existing) return;
    const highlights = onlyNote && existing.color
      ? await useCases.saveHighlight({ key, color: existing.color })
      : (!onlyNote && existing.note ? await useCases.saveHighlight({ key, note: existing.note }) : await useCases.removeHighlight(key));
    setData((prev) => ({ ...prev, highlights }));
  }, [data.highlights]);

  const saveVerseNote = useCallback(async (verseNumber: number, note: string) => {
    const key = `${data.selectedBook}_${data.selectedChapter}_${verseNumber}`;
    const existing = data.highlights[key];
    try {
      const trimmed = note.trim();
      const highlights = !trimmed && !existing?.color
        ? await useCases.removeHighlight(key)
        : await useCases.saveHighlight({ key, color: existing?.color, note: trimmed || undefined });
      setData((prev) => ({ ...prev, highlights }));
    } catch (err) { setError(err instanceof Error ? err.message : 'Error al guardar nota'); }
  }, [data.selectedBook, data.selectedChapter, data.highlights]);

  const toggleSpeech = useCallback((rate = 1) => {
    if (data.isSpeaking) {
      speechService.stop((speaking) => setData((prev) => ({ ...prev, isSpeaking: speaking })));
      return;
    }
    if (!data.chapterData) return;
    const fullText = data.chapterData.verses.map((v) => v.text).join(' ');
    speechService.speak(`${data.chapterData.bookName} capítulo ${data.chapterData.chapter}. ${fullText}`, rate, (speaking) => {
      setData((prev) => ({ ...prev, isSpeaking: speaking }));
    });
  }, [data.chapterData, data.isSpeaking]);

  const projectActiveVerse = useCallback((verse?: BibleVerse, themeMeta?: { slideCurrent: number; slideTotal: number; themeName: string }): boolean => {
    if (!data.chapterData) return false;
    const targetNum = verse?.number ?? data.selectedVerse;
    if (targetNum === null) return false;
    sendVerseToProjector(data.chapterData, targetNum, data.selectedVersion, themeMeta);
    return true;
  }, [data.chapterData, data.selectedVerse, data.selectedVersion, sendVerseToProjector]);

  const dismissVerseHint = useCallback(() => {
    bibleLocalSource.dismissVerseHint();
    setVerseHintSeen(true);
  }, []);

  const downloadVersion = useCallback(async (versionId: string, onProgress?: (pct: number) => void) => {
    setError(null);
    await bibleOfflineSource.downloadVersion(versionId, onProgress);
    setDownloadedVersions(await bibleOfflineSource.listDownloaded());
  }, []);

  const removeOfflineVersion = useCallback(async (versionId: string) => {
    setError(null);
    await bibleOfflineSource.removeVersion(versionId);
    setDownloadedVersions(await bibleOfflineSource.listDownloaded());
  }, []);

  return { data, studied, verseHintSeen, downloadedVersions, dismissVerseHint, downloadVersion, removeOfflineVersion, isLoading, error, selectBook, selectChapter, selectVersion, setCompareVersion, searchBible, selectVerse, toggleHighlight, removeHighlightEntry, saveVerseNote, toggleSpeech, projectActiveVerse, loadChapter, toggleStudiedChapter };
}
