import { useCallback, useEffect, useRef, useState, type FormEvent } from 'react';
import { ChevronDown, FileText, Link2, MonitorPlay, Pause, Play, RotateCcw, Volume2 } from '../../../../core/theme/app_icon';
import { ContainerFormat } from '../../../../core/components/ContainerFormat';
import { NavigationPillFormat } from '../../../../core/components/NavigationPillFormat';
import { SnackBarFormat } from '../../../../core/components/SnackBarFormat';
import { projectorChannel, type ProjectorPayload, type ProjectorVideoStatus } from '../../../../core/realtime/projector_channel';
import { useSwipeNavigation } from '../../../../core/utils/use_swipe_navigation';
import type { Hymn, HymnVideoSelection } from '../../domain/entities/Hymn';
import { useHymnLibrary } from '../hooks/useHymnLibrary';

type HymnSlide = { kind: 'cover'; num: number; title: string } | { kind: 'stanza'; badge: string; text: string; stanzaIndex: number };
const INITIAL_VIDEO_STATUS: ProjectorVideoStatus = { currentTime: 0, duration: 0, isPlaying: false };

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
  const [videoStatus, setVideoStatus] = useState(INITIAL_VIDEO_STATUS);
  const [videoVolume, setVideoVolume] = useState(70);
  const [hymnModalOpen, setHymnModalOpen] = useState(false);
  const [hymnFilter, setHymnFilter] = useState('');
  const videoMenuRef = useRef<HTMLDivElement>(null);
  const isVideoProjected = projectionMode === 'video';

  useEffect(() => {
    if (!videoMenuOpen) return;
    const onPointerDown = (event: MouseEvent) => {
      if (!videoMenuRef.current?.contains(event.target as Node)) setVideoMenuOpen(false);
    };
    window.addEventListener('mousedown', onPointerDown);
    return () => window.removeEventListener('mousedown', onPointerDown);
  }, [videoMenuOpen]);

  const selected = hymns.find((h) => h.num === selectedNum) ?? hymns[0] ?? null;
  const slides = selected ? buildHymnSlides(selected) : [];
  const selectedHymnNum = selected?.num;
  const hymnIdx = hymns.findIndex((h) => h.num === selected?.num);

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
      }
    });
    return () => { unsubscribe(); unsubscribeCommands(); };
  }, []);

  const hasChorus = Boolean(selected?.hasChorus);
  const getStanzaLabel = useCallback((idx: number) => (hasChorus && idx === 0 ? 'Coro' : `Estrofa ${hasChorus ? idx : idx + 1}`), [hasChorus]);

  const sendSlide = useCallback((hymn: Hymn, index: number) => {
    const allSlides = buildHymnSlides(hymn);
    const slidePayloads: Omit<ProjectorPayload, 'slides'>[] = allSlides.map((slide, idx) =>
      slide.kind === 'cover'
        ? { type: 'hymn-cover', title: String(slide.num), content: slide.title, slideCurrent: idx + 1, slideTotal: allSlides.length }
        : { type: 'hymn', title: `Himno ${hymn.num} — ${hymn.title}`, content: slide.text, cornerBadge: slide.badge, slideCurrent: idx + 1, slideTotal: allSlides.length },
    );
    const current = slidePayloads[index];
    if (current) projectorChannel.send({ ...current, slides: slidePayloads });
  }, []);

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
      const next = Math.max(0, Math.min(slideIndex + delta, slides.length - 1));
      setSlideIndex(next);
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
  }, [selected, slideIndex, slides.length, sendSlide]);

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
        <h2>Himnario Adventista</h2>
        {selected && (
          <div className="row-gap hymn-action-row" data-tour="hymn-project">
            <button type="button" className="btn-secondary" title="Solo diapositivas de letra (ideal para piano o canto en vivo)" onClick={() => {
              setProjectionMode('slides');
              setVideoStatus(INITIAL_VIDEO_STATUS);
              setSlideIndex(0);
              sendSlide(selected, 0);
              projectorChannel.openWindow();
            }}>
              <FileText size={16} /><span>Letra</span>
            </button>
            <div className="tools-menu-wrap" ref={videoMenuRef}>
              <div className="split-btn-group">
                <button type="button" className="btn-primary split-btn-main" disabled={!videoSelection.videoId} onClick={toggleVideoProjection}>
                  <MonitorPlay size={16} /><span>{isVideoProjected ? 'Detener' : 'Video'}</span>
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
        <div className="modal-backdrop" onClick={() => setHymnModalOpen(false)}>
          <div className="modal-card modal-wide" onClick={(event) => event.stopPropagation()}>
            <div className="modal-header"><h3>Seleccionar himno</h3></div>
            <input autoFocus type="search" className="form-input" placeholder="Buscar por número, título o letra..." value={hymnFilter} onChange={(event) => setHymnFilter(event.target.value)} />
            <div className="modal-body col-gap">
                {
                  filteredHymns.map((h) => (
                    <button key={h.num} type="button" className={`study-row-card ${selected?.num === h.num ? 'active' : ''}`} onClick={() => { handleSelectHymn(h.num); setHymnModalOpen(false); }}>
                      <span>{h.num}. {h.title}</span>
                    </button>
                  ))
                }
            </div>
            <div className="row-end"><button type="button" className="btn-secondary" onClick={() => setHymnModalOpen(false)}>Cerrar</button></div>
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
        </div>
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
      <NavigationPillFormat
        title={selected ? `${selected.num}. ${selected.title}` : 'Himnario'}
        prevLabel="Himno anterior"
        nextLabel="Himno siguiente"
        prevDisabled={hymnIdx <= 0}
        nextDisabled={hymnIdx < 0 || hymnIdx >= hymns.length - 1}
        onPrev={() => { if (hymnIdx > 0) handleSelectHymn(hymns[hymnIdx - 1].num); }}
        onNext={() => { if (hymnIdx >= 0 && hymnIdx < hymns.length - 1) handleSelectHymn(hymns[hymnIdx + 1].num); }}
        onOpen={() => { setHymnFilter(''); setHymnModalOpen(true); }}
      />
      <SnackBarFormat message={error || videoFormError || videoStatus.error || ''} type="error" onClose={() => setVideoFormError(null)} />
    </>
  );
}
