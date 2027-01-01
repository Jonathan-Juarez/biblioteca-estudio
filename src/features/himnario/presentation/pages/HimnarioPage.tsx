import { useCallback, useEffect, useMemo, useRef, useState, type FormEvent } from 'react';
import { ChevronDown, FolderOpen, Link2, MonitorPlay, Pause, Play, RotateCcw, Search, Trash2, Volume2, X } from '../../../../core/theme/app_icon';
import { ContainerFormat } from '../../../../core/components/ContainerFormat';
import { SnackBarFormat } from '../../../../core/components/SnackBarFormat';
import { appStorage } from '../../../../core/storage/app_storage';
import { projectorChannel, type ProjectorPayload, type ProjectorVideoStatus } from '../../../../core/realtime/projector_channel';
import { useSwipeNavigation } from '../../../../core/utils/use_swipe_navigation';
import type { Hymn, HymnVideoSelection } from '../../domain/entities/Hymn';
import { hymnLocalAudioSource, type HymnAudioMode, type LocalAudioState } from '../../data/sources/hymn_local_audio_source';
import { hymnLocalSource } from '../../data/sources/hymn_local_source';
import { useHymnLibrary } from '../hooks/useHymnLibrary';

type HymnSlide = { kind: 'cover'; num: number; title: string } | { kind: 'stanza'; badge: string; text: string; stanzaIndex: number };
const INITIAL_VIDEO_STATUS: ProjectorVideoStatus = { currentTime: 0, duration: 0, isPlaying: false };
const HYMN_LOCAL_PREFS_KEY = 'be_hymn_local_prefs';
interface HymnLocalPrefs { audioMode: HymnAudioMode | 'none'; autoAdvance: boolean; preferOriginalSlides: boolean; }
const readLocalPrefs = (): HymnLocalPrefs => {
  const saved = appStorage.getJson<Partial<HymnLocalPrefs>>(HYMN_LOCAL_PREFS_KEY, {});
  return {
    audioMode: saved.audioMode === 'none' || saved.audioMode === 'instrumental' ? saved.audioMode : 'cantado',
    autoAdvance: saved.autoAdvance ?? true,
    preferOriginalSlides: saved.preferOriginalSlides ?? true,
  };
};

const cleanChorusPrefix = (text: string) => text.replace(/^Coro\s*:?\s*/i, '').trim();
const normalizeSearch = (s: string) => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
const buildHymnSlides = (hymn: Hymn): HymnSlide[] => {
  const slides: HymnSlide[] = [{ kind: 'cover', num: hymn.num, title: hymn.title }];
  if (hymn.hasChorus) {
    for (let i = 1; i < hymn.stanzas.length; i++) {
      slides.push({ kind: 'stanza', badge: String(i), text: hymn.stanzas[i], stanzaIndex: i });
      slides.push({ kind: 'stanza', badge: 'Coro', text: cleanChorusPrefix(hymn.stanzas[0] ?? ''), stanzaIndex: 0 });
    }
  } else {
    hymn.stanzas.forEach((text, i) => slides.push({ kind: 'stanza', badge: String(i + 1), text, stanzaIndex: i }));
  }
  return slides;
};

// Página del Himnario Adventista con modo Video (con música) y modo Letra sin audio (para piano/en vivo)
export function HimnarioPage() {
  const { data: hymns, isLoading, error, getVideoSelection, saveVideoSelection, resetVideoSelection } = useHymnLibrary();
  const [selectedNum, setSelectedNum] = useState(1);
  const [stanzaIdx, setStanzaIdx] = useState(0);
  const [slideIndex, setSlideIndex] = useState(0);
  const [videoSelection, setVideoSelection] = useState<HymnVideoSelection>({ videoId: null, isCustom: false });
  const [videoDialogOpen, setVideoDialogOpen] = useState(false);
  const [videoUrlDraft, setVideoUrlDraft] = useState('');
  const [videoFormError, setVideoFormError] = useState<string | null>(null);
  const [projectionMode, setProjectionMode] = useState<'none' | 'slides' | 'video'>('none');
  const [videoMenuOpen, setVideoMenuOpen] = useState(false);
  const [letraMenuOpen, setLetraMenuOpen] = useState(false);
  const [videoStatus, setVideoStatus] = useState(INITIAL_VIDEO_STATUS);
  const [videoVolume, setVideoVolume] = useState(70);
  const [localAudio, setLocalAudio] = useState<LocalAudioState>(() => ({ supported: hymnLocalAudioSource.isSupported(), status: 'idle', folders: [], count: 0 }));
  const [audioMode, setAudioMode] = useState<HymnAudioMode | 'none'>(() => readLocalPrefs().audioMode);
  const [audioStatus, setAudioStatus] = useState(INITIAL_VIDEO_STATUS);
  const [audioVolume, setAudioVolume] = useState(80);
  const [autoAdvance, setAutoAdvance] = useState(() => readLocalPrefs().autoAdvance);
  const [preferOriginalSlides, setPreferOriginalSlides] = useState(() => readLocalPrefs().preferOriginalSlides);
  const [hymnTimings, setHymnTimings] = useState<Record<string, number[]>>({});
  const [rawTimings, setRawTimings] = useState<Record<string, number[]>>({});
  const [slideImageUrls, setSlideImageUrls] = useState<string[]>([]);
  const [localAudioError, setLocalAudioError] = useState<string | null>(null);
  const [hymnModalOpen, setHymnModalOpen] = useState(false);
  const [hymnFilter, setHymnFilter] = useState('');
  const videoMenuRef = useRef<HTMLDivElement>(null);
  const letraMenuRef = useRef<HTMLDivElement>(null);
  const audioRef = useRef<HTMLAudioElement>(null);
  const audioUrlRef = useRef<string | null>(null);
  const isVideoProjected = projectionMode === 'video';

  useEffect(() => {
    if (!videoMenuOpen && !letraMenuOpen) return;
    const onPointerDown = (event: MouseEvent) => {
      const target = event.target as Node;
      if (!videoMenuRef.current?.contains(target)) setVideoMenuOpen(false);
      if (!letraMenuRef.current?.contains(target)) setLetraMenuOpen(false);
    };
    window.addEventListener('mousedown', onPointerDown);
    return () => window.removeEventListener('mousedown', onPointerDown);
  }, [videoMenuOpen, letraMenuOpen]);

  const selected = hymns.find((h) => h.num === selectedNum) ?? hymns[0] ?? null;
  const slides = useMemo(() => (selected ? buildHymnSlides(selected) : []), [selected]);
  const selectedHymnNum = selected?.num;
  const hymnIdx = hymns.findIndex((h) => h.num === selected?.num);
  const localEntry = localAudio.status === 'ready' && selectedHymnNum ? hymnLocalAudioSource.getEntry(selectedHymnNum) : null;
  const hasOriginalSlides = Boolean(localEntry?.slides?.length);
  const useOriginalSlides = hasOriginalSlides && preferOriginalSlides && slideImageUrls.length > 0;
  const activeSlideCount = useOriginalSlides ? slideImageUrls.length : slides.length;
  const activeAudioMode: HymnAudioMode | 'none' = audioMode === 'none'
    ? 'none'
    : (localEntry?.[audioMode] ? audioMode : (localEntry?.cantado ? 'cantado' : (localEntry?.instrumental ? 'instrumental' : 'none')));

  const stopLocalAudio = useCallback(() => {
    if (audioRef.current) {
      audioRef.current.pause();
      audioRef.current.removeAttribute('src');
      audioRef.current.load();
    }
    if (audioUrlRef.current) {
      URL.revokeObjectURL(audioUrlRef.current);
      audioUrlRef.current = null;
    }
    setAudioStatus(INITIAL_VIDEO_STATUS);
  }, []);

  useEffect(() => {
    let isMounted = true;
    void hymnLocalSource.getTimings().then((timings) => { if (isMounted) setHymnTimings(timings); });
    void hymnLocalSource.getRawTimings().then((timings) => { if (isMounted) setRawTimings(timings); });
    if (!hymnLocalAudioSource.isSupported()) return () => { isMounted = false; };
    void hymnLocalAudioSource.loadSaved().then((state) => { if (isMounted) setLocalAudio(state); }).catch(() => {});
    return () => { isMounted = false; };
  }, []);

  useEffect(() => {
    const handles = localEntry?.slides;
    let active = true;
    const created: string[] = [];
    if (!handles?.length) {
      Promise.resolve().then(() => { if (active) setSlideImageUrls([]); });
      return () => { active = false; };
    }
    void Promise.all(handles.map((h) => h.getFile())).then((files) => {
      if (!active) return;
      for (const file of files) created.push(URL.createObjectURL(file));
      setSlideImageUrls(created);
    }).catch(() => { if (active) setSlideImageUrls([]); });
    return () => {
      active = false;
      for (const url of created) URL.revokeObjectURL(url);
    };
  }, [localEntry]);

  useEffect(() => () => {
    if (audioUrlRef.current) { URL.revokeObjectURL(audioUrlRef.current); audioUrlRef.current = null; }
  }, []);
  useEffect(() => { if (isVideoProjected) audioRef.current?.pause(); }, [isVideoProjected]);
  useEffect(() => { if (audioRef.current) audioRef.current.volume = audioVolume / 100; }, [audioVolume]);
  useEffect(() => {
    appStorage.setJson<HymnLocalPrefs>(HYMN_LOCAL_PREFS_KEY, { audioMode, autoAdvance, preferOriginalSlides });
  }, [audioMode, autoAdvance, preferOriginalSlides]);

  const handleAddAudioFolder = async () => {
    try {
      const next = await hymnLocalAudioSource.addFolder();
      if (next) { stopLocalAudio(); setLocalAudio(next); setLocalAudioError(null); }
    } catch (err) {
      setLocalAudioError(err instanceof Error ? err.message : 'No se pudo vincular la carpeta de audio.');
    }
  };

  const handleReactivateAudioFolder = async () => {
    try {
      const next = await hymnLocalAudioSource.requestPermission();
      stopLocalAudio();
      setLocalAudio(next);
      setLocalAudioError(null);
    } catch (err) {
      setLocalAudioError(err instanceof Error ? err.message : 'No se pudo reactivar la carpeta de audio.');
    }
  };

  const handleRemoveAudioFolder = async (name: string) => {
    stopLocalAudio();
    setLocalAudio(await hymnLocalAudioSource.removeFolder(name));
  };

  const selectAudioMode = (mode: HymnAudioMode | 'none') => {
    if (mode === activeAudioMode) return;
    stopLocalAudio();
    setAudioMode(mode);
  };

  const playLocalMode = async (mode: HymnAudioMode | 'none', restart = false) => {
    if (mode === 'none') {
      stopLocalAudio();
      setAudioMode('none');
      return;
    }
    const handle = localEntry?.[mode];
    const audio = audioRef.current;
    if (!handle || !audio) return;
    try {
      if (audioUrlRef.current && activeAudioMode === mode && audio.src) {
        if (restart) {
          audio.currentTime = 0;
          await audio.play();
        } else if (audio.paused) {
          await audio.play();
        } else {
          audio.pause();
        }
        return;
      }
      stopLocalAudio();
      const file = await handle.getFile();
      const url = URL.createObjectURL(file);
      audioUrlRef.current = url;
      setAudioMode(mode);
      audio.src = url;
      audio.volume = audioVolume / 100;
      await audio.play();
    } catch {
      setLocalAudioError('No se pudo reproducir el archivo de audio local.');
    }
  };

  useEffect(() => {
    let isMounted = true;
    if (selectedHymnNum) {
      void getVideoSelection(selectedHymnNum).then((selection) => { if (isMounted) setVideoSelection(selection); }).catch(() => {
        if (isMounted) setVideoSelection({ videoId: null, isCustom: false });
      });
    }
    return () => { isMounted = false; };
  }, [getVideoSelection, selectedHymnNum]);

  useEffect(() => {
    const unsubscribe = projectorChannel.subscribeVideoStatus(setVideoStatus);
    const unsubscribeCommands = projectorChannel.subscribeCommands((command) => {
      if (command === 'close') {
        setProjectionMode('none');
        setVideoStatus(INITIAL_VIDEO_STATUS);
        stopLocalAudio();
      }
    });
    return () => { unsubscribe(); unsubscribeCommands(); };
  }, [stopLocalAudio]);

  const hasChorus = Boolean(selected?.hasChorus);
  const getStanzaLabel = useCallback((idx: number) => (hasChorus && idx === 0 ? 'Coro' : `Estrofa ${hasChorus ? idx : idx + 1}`), [hasChorus]);

  const seekAudioToSlide = useCallback((hymnNum: number, targetSlide: number) => {
    const audio = audioRef.current;
    if (!autoAdvance || !audio?.src) return;
    const cues = (useOriginalSlides ? rawTimings : hymnTimings)[String(hymnNum)];
    const targetSec = cues?.[targetSlide];
    if (typeof targetSec === 'number' && Number.isFinite(targetSec)) {
      audio.currentTime = targetSec;
    }
  }, [autoAdvance, hymnTimings, rawTimings, useOriginalSlides]);

  const sendSlide = useCallback((hymn: Hymn, index: number) => {
    if (useOriginalSlides && slideImageUrls.length > 0) {
      const slidePayloads: Omit<ProjectorPayload, 'slides'>[] = slideImageUrls.map((url, idx) => ({
        type: 'hymn',
        title: `Himno ${hymn.num} — ${hymn.title}`,
        coverSrc: url,
        slideCurrent: idx + 1,
        slideTotal: slideImageUrls.length,
      }));
      const current = slidePayloads[Math.min(index, slidePayloads.length - 1)];
      if (current) projectorChannel.send({ ...current, slides: slidePayloads });
      return;
    }
    const allSlides = buildHymnSlides(hymn);
    const slidePayloads: Omit<ProjectorPayload, 'slides'>[] = allSlides.map((slide, idx) =>
      slide.kind === 'cover'
        ? { type: 'hymn-cover', title: String(slide.num), content: slide.title, slideCurrent: idx + 1, slideTotal: allSlides.length }
        : { type: 'hymn', title: `Himno ${hymn.num} — ${hymn.title}`, content: slide.text, cornerBadge: slide.badge, slideCurrent: idx + 1, slideTotal: allSlides.length },
    );
    const current = slidePayloads[index];
    if (current) projectorChannel.send({ ...current, slides: slidePayloads });
  }, [slideImageUrls, useOriginalSlides]);

  const openVideoDialog = () => {
    setVideoUrlDraft(videoSelection.videoId ? `https://www.youtube.com/watch?v=${videoSelection.videoId}` : '');
    setVideoFormError(null);
    setVideoDialogOpen(true);
  };

  const handleSaveVideo = async (event: FormEvent) => {
    event.preventDefault();
    if (!selected) return;
    try {
      saveVideoSelection(selected.num, videoUrlDraft);
      const selection = await getVideoSelection(selected.num);
      setVideoSelection(selection);
      setVideoDialogOpen(false);
      setVideoFormError(null);
      if (isVideoProjected && selection.videoId) {
        projectorChannel.send({ type: 'youtube-video', videoId: selection.videoId, title: `Himno ${selected.num}: ${selected.title}` });
      }
    } catch (err) {
      setVideoFormError(err instanceof Error ? err.message : 'No se pudo guardar el enlace.');
    }
  };

  const handleResetVideo = async () => {
    if (!selected) return;
    try {
      const selection = await resetVideoSelection(selected.num);
      setVideoSelection(selection);
      if (isVideoProjected) {
        if (selection.videoId) projectorChannel.send({ type: 'youtube-video', videoId: selection.videoId, title: `Himno ${selected.num}: ${selected.title}` });
        else { setProjectionMode('slides'); sendSlide(selected, slideIndex); }
      }
    } catch (err) {
      setVideoFormError(err instanceof Error ? err.message : 'No se pudo restablecer el video.');
    }
  };

  const toggleVideoProjection = () => {
    if (!selected) return;
    if (isVideoProjected) {
      setProjectionMode('slides');
      setVideoStatus(INITIAL_VIDEO_STATUS);
      sendSlide(selected, slideIndex);
      return;
    }
    if (!videoSelection.videoId) return;
    projectorChannel.send({ type: 'youtube-video', videoId: videoSelection.videoId, title: `Himno ${selected.num}: ${selected.title}` });
    projectorChannel.openWindow();
    setProjectionMode('video');
  };

  const handleSelectHymn = (num: number) => {
    const nextHymn = hymns.find((h) => h.num === num);
    stopLocalAudio();
    setSelectedNum(num);
    setStanzaIdx(0);
    setSlideIndex(0);
    setVideoFormError(null);
    if (!nextHymn || projectionMode === 'none') return;
    if (projectionMode === 'slides') {
      sendSlide(nextHymn, 0);
    } else if (projectionMode === 'video') {
      setVideoStatus(INITIAL_VIDEO_STATUS);
      void getVideoSelection(num).then((selection) => {
        if (selection.videoId) {
          projectorChannel.send({ type: 'youtube-video', videoId: selection.videoId, title: `Himno ${nextHymn.num}: ${nextHymn.title}` });
        } else {
          setProjectionMode('slides');
          sendSlide(nextHymn, 0);
        }
      });
    }
  };

  const swipe = useSwipeNavigation(
    () => { if (hymnIdx > 0) handleSelectHymn(hymns[hymnIdx - 1].num); },
    () => { if (hymnIdx >= 0 && hymnIdx < hymns.length - 1) handleSelectHymn(hymns[hymnIdx + 1].num); },
  );

  useEffect(() => {
    if (!selected) return;
    const move = (delta: number) => {
      const next = Math.max(0, Math.min(slideIndex + delta, activeSlideCount - 1));
      if (next === slideIndex) return;
      setSlideIndex(next);
      if (!useOriginalSlides) {
        const targetStanza = slides[next];
        if (targetStanza?.kind === 'stanza') setStanzaIdx(targetStanza.stanzaIndex);
      }
      seekAudioToSlide(selected.num, next);
      sendSlide(selected, next);
    };
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      const tag = target?.tagName;
      if (e.isComposing || e.ctrlKey || e.metaKey || e.altKey || e.shiftKey || e.getModifierState('Control') || e.getModifierState('Meta') || e.getModifierState('Alt') || tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || target?.isContentEditable) return;
      if (e.key === 'Escape') { setHymnModalOpen(false); return; }
      if (document.querySelector('.modal-backdrop')) return;
      if (e.key === 'ArrowDown' || e.key === 'ArrowRight') { e.preventDefault(); move(1); }
      else if (e.key === 'ArrowUp' || e.key === 'ArrowLeft') { e.preventDefault(); move(-1); }
      else if (e.key.toLowerCase() === 'b') { e.preventDefault(); setHymnFilter(''); setHymnModalOpen(true); }
    };
    window.addEventListener('keydown', onKeyDown);
    const unsub = projectorChannel.subscribeCommands((cmd) => {
      if (cmd !== 'close') move(cmd === 'next' ? 1 : -1);
    });
    return () => { window.removeEventListener('keydown', onKeyDown); unsub(); };
  }, [activeSlideCount, selected, slideIndex, slides, useOriginalSlides, seekAudioToSlide, sendSlide]);

  const youtubeUrl = selected ? `https://www.youtube.com/results?search_query=${encodeURIComponent(`Himno ${selected.num} ${selected.title} Himnario Adventista`)}` : '';
  const formatTime = (seconds: number) => `${Math.floor(seconds / 60)}:${Math.floor(seconds % 60).toString().padStart(2, '0')}`;

  const needle = normalizeSearch(hymnFilter.trim());
  const filteredHymns = needle
    ? [
      ...hymns.filter((h) => normalizeSearch(`${h.num} ${h.title}`).includes(needle)),
      ...hymns.filter((h) => !normalizeSearch(`${h.num} ${h.title}`).includes(needle) && normalizeSearch(h.stanzas.join(' ')).includes(needle)),
    ]
    : hymns;

  return (
    <>
      <div className="page-header">
        <h2>{selected ? `${selected.num}. ${selected.title}` : 'Himnario Adventista'}</h2>
        {selected && (
          <div className="row-gap hymn-action-row">
            <button type="button" aria-label="Buscar himno" title="Buscar himno (B)" className="btn-secondary" data-tour="hymn-search" onClick={() => { setHymnFilter(''); setHymnModalOpen(true); }}>
              <Search size={16} />
            </button>
            <div className="tools-menu-wrap" ref={letraMenuRef} data-tour="hymn-local">
              <div className="split-btn-group">
                <button type="button" className={`btn-secondary${localAudio.supported ? ' split-btn-main' : ''}`} title={projectionMode === 'slides' ? 'Detener proyección local y audio' : 'Proyecta diapositivas locales desde el inicio junto al audio seleccionado'} onClick={() => {
                  if (projectionMode === 'slides') {
                    stopLocalAudio();
                    setProjectionMode('none');
                    projectorChannel.closeWindow();
                    return;
                  }
                  setProjectionMode('slides');
                  setVideoStatus(INITIAL_VIDEO_STATUS);
                  setSlideIndex(0);
                  sendSlide(selected, 0);
                  projectorChannel.openWindow();
                  if (activeAudioMode !== 'none' && localEntry?.[activeAudioMode]) {
                    void playLocalMode(activeAudioMode, true);
                  }
                }}>
                  <FolderOpen size={16} /><span>{projectionMode === 'slides' ? 'Detener' : 'Local'}</span>
                </button>
                {localAudio.supported && (
                  <button type="button" aria-label="Opciones de audio local" className="btn-secondary split-btn-caret" onClick={() => setLetraMenuOpen((open) => !open)}>
                    <ChevronDown size={15} />
                  </button>
                )}
              </div>
              {letraMenuOpen && localAudio.supported && (
                <div className="tools-menu" onClick={() => setLetraMenuOpen(false)}>
                  {localAudio.status === 'needs-permission' && (
                    <button type="button" className="tools-item" onClick={() => void handleReactivateAudioFolder()}>
                      <FolderOpen size={15} /><span>Reactivar audio local</span>
                    </button>
                  )}
                  <button type="button" className="tools-item" onClick={() => void handleAddAudioFolder()}>
                    <FolderOpen size={15} /><span>{localAudio.folders.length > 0 ? 'Agregar otra carpeta' : 'Vincular carpeta de audio'}</span>
                  </button>
                  {localAudio.folders.map((name) => (
                    <button key={name} type="button" className="tools-item" onClick={() => void handleRemoveAudioFolder(name)}>
                      <Trash2 size={15} /><span>Quitar «{name}»</span>
                    </button>
                  ))}
                </div>
              )}
            </div>
            <div className="tools-menu-wrap" ref={videoMenuRef} data-tour="hymn-youtube">
              <div className="split-btn-group">
                <button type="button" className="btn-primary split-btn-main" disabled={!videoSelection.videoId} title="Proyecta el video de YouTube" onClick={toggleVideoProjection}>
                  <MonitorPlay size={16} /><span>{isVideoProjected ? 'Detener' : 'YouTube'}</span>
                </button>
                <button type="button" aria-label="Opciones de video" className="btn-primary split-btn-caret" onClick={() => setVideoMenuOpen((open) => !open)}>
                  <ChevronDown size={15} />
                </button>
              </div>
              {videoMenuOpen && (
                <div className="tools-menu" onClick={() => setVideoMenuOpen(false)}>
                  <a href={youtubeUrl} target="_blank" rel="noopener noreferrer" className="tools-item">
                    <Play size={15} /><span>Ver en YouTube</span>
                  </a>
                  <button type="button" className="tools-item" onClick={openVideoDialog}>
                    <Link2 size={15} /><span>Cambiar video</span>
                  </button>
                  {videoSelection.isCustom && (
                    <button type="button" className="tools-item" onClick={() => void handleResetVideo()}>
                      <RotateCcw size={15} /><span>Restablecer video</span>
                    </button>
                  )}
                </div>
              )}
            </div>
          </div>
        )}
      </div>
      {hymnModalOpen && (
        <div className="modal-backdrop bible-command-backdrop" onClick={() => setHymnModalOpen(false)}>
          <div className="bible-command" role="dialog" aria-modal="true" aria-label="Buscar himno" onClick={(event) => event.stopPropagation()} onKeyDown={(event) => {
            if (event.key === 'Escape') { event.preventDefault(); setHymnModalOpen(false); }
          }}>
            <form className="bible-command-search" onSubmit={(event) => {
              event.preventDefault();
              if (filteredHymns[0]) { handleSelectHymn(filteredHymns[0].num); setHymnModalOpen(false); }
            }}>
              <Search size={20} aria-hidden="true" />
              <input autoFocus type="search" aria-label="Buscar por número, título o letra" placeholder="Buscar por número, título o letra..." value={hymnFilter} onChange={(event) => setHymnFilter(event.target.value)} />
              {hymnFilter && <button type="button" className="bible-command-icon" aria-label="Limpiar búsqueda" onClick={() => setHymnFilter('')}><X size={18} /></button>}
              <button type="button" className="bible-command-icon" aria-label="Cerrar búsqueda" onClick={() => setHymnModalOpen(false)}><X size={18} /></button>
            </form>
            <div className="bible-command-results">
              {filteredHymns.map((h) => (
                <button key={h.num} type="button" className={`bible-command-result ${selected?.num === h.num ? 'active' : ''}`} onClick={() => { handleSelectHymn(h.num); setHymnModalOpen(false); }}>
                  <span className="status-badge">{h.num}</span>
                  <span>{h.title}</span>
                </button>
              ))}
              {filteredHymns.length === 0 && <p className="bible-command-message">No se encontraron himnos para esa búsqueda.</p>}
            </div>
          </div>
        </div>
      )}
      {isVideoProjected && (
        <div className="row-gap hymn-video-controls">
          <button type="button" className="btn-secondary" aria-label={videoStatus.isPlaying ? 'Pausar video' : 'Reproducir video'} onClick={() => projectorChannel.sendVideoCommand({ action: videoStatus.isPlaying ? 'pause' : 'play' })}>
            {videoStatus.isPlaying ? <Pause size={16} /> : <Play size={16} />}
          </button>
          <input aria-label="Posición del video" type="range" min={0} max={videoStatus.duration || 0} step={1} value={Math.min(videoStatus.currentTime, videoStatus.duration || 0)} onChange={(event) => projectorChannel.sendVideoCommand({ action: 'seek', value: Number(event.target.value) })} />
          <span className="status-badge">{formatTime(videoStatus.currentTime)} / {formatTime(videoStatus.duration)}</span>
          <Volume2 size={16} />
          <input aria-label="Volumen del video" type="range" min={0} max={100} step={1} value={videoVolume} onChange={(event) => {
            const value = Number(event.target.value);
            setVideoVolume(value);
            projectorChannel.sendVideoCommand({ action: 'volume', value });
          }} />
        </div>
      )}
      {!isVideoProjected && localEntry && (
        <div className="hymn-local-bar">
          <div className="hymn-local-modes">
            <div className="hymn-local-audio-group">
              <button type="button" className={activeAudioMode === 'none' ? 'btn-primary' : 'btn-secondary'} onClick={() => selectAudioMode('none')}>Solo letra</button>
              {localEntry.cantado && (
                <button type="button" className={activeAudioMode === 'cantado' ? 'btn-primary' : 'btn-secondary'} onClick={() => selectAudioMode('cantado')}>Cantado</button>
              )}
              {localEntry.instrumental && (
                <button type="button" className={activeAudioMode === 'instrumental' ? 'btn-primary' : 'btn-secondary'} onClick={() => selectAudioMode('instrumental')}>Instrumental</button>
              )}
            </div>
            {(hasOriginalSlides || activeAudioMode !== 'none') && (
              <div className="hymn-local-options">
                {hasOriginalSlides && (
                  <button type="button" aria-pressed={preferOriginalSlides} title="Alterna entre diapositivas originales (.jpg) y texto nativo" className={preferOriginalSlides ? 'btn-primary' : 'btn-secondary'} onClick={() => setPreferOriginalSlides((v) => !v)}>
                    {preferOriginalSlides ? 'Original' : 'Texto'}
                  </button>
                )}
                {activeAudioMode !== 'none' && (
                  <button type="button" aria-pressed={autoAdvance} title="Avanza diapositivas automáticamente según los tiempos del himno" className={autoAdvance ? 'btn-primary' : 'btn-secondary'} onClick={() => setAutoAdvance((v) => !v)}>Auto</button>
                )}
              </div>
            )}
          </div>
          {activeAudioMode !== 'none' && (
            <div className="hymn-local-transport">
              <button type="button" className="btn-secondary" aria-label={audioStatus.isPlaying ? 'Pausar audio' : 'Reproducir audio'} onClick={() => void playLocalMode(activeAudioMode)}>
                {audioStatus.isPlaying ? <Pause size={16} /> : <Play size={16} />}
              </button>
              <input aria-label="Posición del audio" type="range" min={0} max={audioStatus.duration || 0} step={1} value={Math.min(audioStatus.currentTime, audioStatus.duration || 0)} onChange={(event) => {
                if (audioRef.current) audioRef.current.currentTime = Number(event.target.value);
              }} />
              <span className="status-badge">{formatTime(audioStatus.currentTime)} / {formatTime(audioStatus.duration)}</span>
              <div className="hymn-volume-group">
                <Volume2 size={16} />
                <input aria-label="Volumen del audio" type="range" min={0} max={100} step={1} value={audioVolume} onChange={(event) => setAudioVolume(Number(event.target.value))} />
              </div>
            </div>
          )}
        </div>
      )}
      <audio
        ref={audioRef}
        onTimeUpdate={(e) => {
          const currentTime = e.currentTarget.currentTime;
          const duration = e.currentTarget.duration || 0;
          setAudioStatus((prev) => ({ ...prev, currentTime }));
          if (!autoAdvance || !selected || activeSlideCount <= 1) return;
          const cues = (useOriginalSlides ? rawTimings : hymnTimings)[String(selected.num)];
          let targetIdx = 0;
          if (cues && cues.length > 1) {
            for (let i = cues.length - 1; i >= 0; i--) {
              if (currentTime >= cues[i]) { targetIdx = Math.min(activeSlideCount - 1, i); break; }
            }
          } else if (duration > 0) {
            const introSec = Math.min(5, duration * 0.1);
            const bodySec = Math.max(duration - introSec, 1);
            targetIdx = currentTime < introSec
              ? 0
              : Math.min(activeSlideCount - 1, 1 + Math.floor(((currentTime - introSec) / bodySec) * (activeSlideCount - 1)));
          }
          if (targetIdx !== slideIndex) {
            setSlideIndex(targetIdx);
            if (!useOriginalSlides) {
              const targetStanza = slides[targetIdx];
              if (targetStanza?.kind === 'stanza') setStanzaIdx(targetStanza.stanzaIndex);
            }
            if (projectionMode === 'slides') sendSlide(selected, targetIdx);
          }
        }}
        onLoadedMetadata={(e) => {
          const duration = e.currentTarget.duration || 0;
          setAudioStatus((prev) => ({ ...prev, duration }));
        }}
        onPlay={() => setAudioStatus((prev) => ({ ...prev, isPlaying: true }))}
        onPause={() => setAudioStatus((prev) => ({ ...prev, isPlaying: false }))}
        onEnded={() => setAudioStatus((prev) => ({ ...prev, isPlaying: false, currentTime: 0 }))}
      />
      {videoDialogOpen && (
        <div className="modal-backdrop" onClick={() => setVideoDialogOpen(false)}>
          <form className="modal-card" onClick={(event) => event.stopPropagation()} onSubmit={handleSaveVideo}>
            <h3>Enlace del video de YouTube</h3>
            <input autoFocus type="url" className="form-input" placeholder="https://www.youtube.com/watch?v=..." value={videoUrlDraft} onChange={(event) => setVideoUrlDraft(event.target.value)} />
            <div className="row-end">
              <button type="button" className="btn-secondary" onClick={() => setVideoDialogOpen(false)}>Cancelar</button>
              <button type="submit" className="btn-primary">Guardar</button>
            </div>
          </form>
    bel    </div>
      )}
      <div onTouchStart={swipe.onTouchStart} onTouchEnd={swipe.onTouchEnd}>
          {selected ? (
            <div key={selected.num} className={`col-gap ${swipe.animClass}`}>
              {selected.stanzas.map((stanza, idx) => (
                <ContainerFormat key={idx} variant="primary" className={`question-card ${stanzaIdx === idx ? 'selected' : ''}`} onClick={() => {
                  setStanzaIdx(idx);
                  const targetIndex = slides.findIndex((slide) => slide.kind === 'stanza' && slide.stanzaIndex === idx);
                  const nextSlide = targetIndex >= 0 ? targetIndex : 0;
                  setSlideIndex(nextSlide);
                  seekAudioToSlide(selected.num, nextSlide);
                  if (projectionMode === 'video') setProjectionMode('slides');
                  sendSlide(selected, nextSlide);
                }}>
                  <span className="card-eyebrow">{getStanzaLabel(idx)}</span>
                  <p className="hymn-stanza">{stanza}</p>
                </ContainerFormat>
              ))}
            </div>
          ) : isLoading ? (
            <div className="col-gap" aria-busy="true" aria-label="Cargando himnario">
              {[1, 2, 3].map((i) => <div key={i} className="skeleton-card"><div className="skeleton-line short" /><div className="skeleton-line" /><div className="skeleton-line medium" /></div>)}
            </div>
          ) : <p>No hay himnos disponibles.</p>}
      </div>
      <SnackBarFormat message={error || videoFormError || videoStatus.error || localAudioError || ''} type="error" onClose={() => { setVideoFormError(null); setLocalAudioError(null); }} />
    </>
  );
}
