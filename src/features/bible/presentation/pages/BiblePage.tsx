import { useCallback, useEffect, useRef, useState, type FormEvent } from 'react';
import { useLocation } from 'react-router-dom';
import { Volume2, Square, MonitorPlay, ChevronLeft, ChevronRight, MoreHorizontal, BookMarked, CheckCircle2, Calendar, FolderOpen as FolderKanban, Copy, Pencil, Eraser, X, Search, Globe, Columns2, Send } from '../../../../core/theme/app_icon';
import { ContainerFormat } from '../../../../core/components/ContainerFormat';
import { NavigationPillFormat } from '../../../../core/components/NavigationPillFormat';
import { SnackBarFormat } from '../../../../core/components/SnackBarFormat';
import { projectorChannel } from '../../../../core/realtime/projector_channel';
import { BIBLE_VERSIONS, getVersionTestamentWarning } from '../../../../core/utils/bible_constants';
import { resolveBibleReference } from '../../../../core/utils/bible_reference';
import { HIGHLIGHT_PALETTE, resolveHighlightHex } from '../../../../core/utils/highlight_colors';
import { getTodayRpsp } from '../../../../core/utils/rpsp';
import { useSwipeNavigation } from '../../../../core/utils/use_swipe_navigation';
import type { BibleTheme } from '../../../themes/domain/entities/BibleTheme';
import { ThemesDialog } from '../../../themes/presentation/components/ThemesDialog';
import { DownloadVersionButton } from '../components/DownloadVersionButton';
import { StudyCenterDialog } from '../components/StudyCenterDialog';
import { useBible } from '../hooks/useBible';

// Lector bíblico minimalista estilo YouVersion con AppBar limpia y píldora inferior
export function BiblePage() {
  const location = useLocation();
  const navState = (location.state as { book?: string; chapter?: number; verse?: number } | null) ?? null;
  const { data, studied, verseHintSeen, downloadedVersions, dismissVerseHint, downloadVersion, removeOfflineVersion, isLoading, error, selectBook, selectChapter, selectVersion, setCompareVersion, searchBible, selectVerse, toggleHighlight, removeHighlightEntry, saveVerseNote, toggleSpeech, projectActiveVerse, loadChapter, toggleStudiedChapter } = useBible(navState?.book, navState?.chapter, navState?.verse ?? null);
  const [query, setQuery] = useState('');
  const [visibleHits, setVisibleHits] = useState(50);
  const [toolsOpen, setToolsOpen] = useState(false);
  const [searchModal, setSearchModal] = useState(false);
  const [versionModal, setVersionModal] = useState<'primary' | 'compare' | null>(null);
  const [navModal, setNavModal] = useState<'books' | 'chapters' | 'verses' | null>(null);
  const [bookFilter, setBookFilter] = useState('');
  const [themesModal, setThemesModal] = useState(false);
  const [studyModal, setStudyModal] = useState(false);
  const [verseOptionsNum, setVerseOptionsNum] = useState<number | null>(null);
  const [noteDraft, setNoteDraft] = useState('');
  const [toast, setToast] = useState<{ message: string; type: 'success' | 'error' | 'warning' | 'info' }>({ message: '', type: 'info' });
  const notify = useCallback((message: string, type: 'success' | 'error' | 'warning' | 'info' = 'info') => setToast({ message, type }), []);
  const [activeTheme, setActiveTheme] = useState<{ theme: BibleTheme; idx: number } | null>(null);
  const toolsMenuRef = useRef<HTMLDivElement>(null);
  const paneTopRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!toolsOpen) return;
    const onPointerDown = (event: MouseEvent) => {
      if (!toolsMenuRef.current?.contains(event.target as Node)) setToolsOpen(false);
    };
    window.addEventListener('mousedown', onPointerDown);
    return () => window.removeEventListener('mousedown', onPointerDown);
  }, [toolsOpen]);
  const paneBottomRef = useRef<HTMLDivElement>(null);
  const syncingScrollRef = useRef(false);

  const syncPaneScroll = (source: 'top' | 'bottom') => {
    if (syncingScrollRef.current) return;
    const from = source === 'top' ? paneTopRef.current : paneBottomRef.current;
    const to = source === 'top' ? paneBottomRef.current : paneTopRef.current;
    if (!from || !to) return;
    const items = Array.from(from.querySelectorAll<HTMLElement>('[data-split-verse]'));
    const current = items.find((el) => el.offsetTop + el.offsetHeight > from.scrollTop + 4) ?? items[items.length - 1];
    if (!current) return;
    const vNum = current.dataset.splitVerse;
    const target = vNum ? to.querySelector<HTMLElement>(`[data-split-verse="${vNum}"]`) : null;
    if (!target) return;
    const ratio = current.offsetHeight > 0 ? Math.max(0, Math.min(1, (from.scrollTop - current.offsetTop) / current.offsetHeight)) : 0;
    syncingScrollRef.current = true;
    to.scrollTop = target.offsetTop + ratio * target.offsetHeight;
    requestAnimationFrame(() => { syncingScrollRef.current = false; });
  };

  const chapter = data.chapterData;
  const swipe = useSwipeNavigation(
    () => { if (chapter && data.selectedChapter > 1) selectChapter(data.selectedChapter - 1); },
    () => { if (chapter && data.selectedChapter < chapter.totalChapters) selectChapter(data.selectedChapter + 1); },
  );
  const chaptersList = Array.from({ length: chapter?.totalChapters ?? 1 }, (_, i) => i + 1);
  const versesList = Array.from({ length: chapter?.verses.length ?? 0 }, (_, i) => i + 1);
  const studiedKey = `${data.selectedBook}_${data.selectedChapter}`;
  const isStudied = studied.includes(studiedKey);
  const rpspToday = getTodayRpsp();
  const currentVersionBadge = BIBLE_VERSIONS.find((v) => v.id === data.selectedVersion)?.bolls ?? 'RV1960';
  const compareVersionBadge = data.compareVersion ? (BIBLE_VERSIONS.find((v) => v.id === data.compareVersion)?.bolls ?? '') : '';

  const toggleStudied = () => {
    toggleStudiedChapter(studiedKey);
    notify(isStudied ? 'Capítulo desmarcado.' : 'Capítulo marcado como estudiado.', isStudied ? 'info' : 'success');
  };

  const jumpToRef = useCallback(async (refText: string, syncProjector = false, themeMeta?: { slideCurrent: number; slideTotal: number; themeName: string }) => {
    const res = await resolveBibleReference(refText);
    if (!res) { notify('No se pudo resolver la cita.', 'error'); return; }
    await loadChapter(res.bookFileName, res.chapter, data.selectedVersion, res.sections[0]?.verses[0]?.number ?? 1, syncProjector, themeMeta);
  }, [data.selectedVersion, loadChapter, notify]);

  const moveThemeQuote = useCallback((delta: number) => {
    if (!activeTheme) return;
    const nextIdx = activeTheme.idx + delta;
    if (nextIdx < -1 || nextIdx >= activeTheme.theme.refs.length) return;
    setActiveTheme({ theme: activeTheme.theme, idx: nextIdx });
    if (nextIdx === -1) {
      projectorChannel.send({ type: 'theme-cover', title: activeTheme.theme.name, slideCurrent: 1, slideTotal: activeTheme.theme.refs.length + 1, themeName: activeTheme.theme.name });
      return;
    }
    jumpToRef(activeTheme.theme.refs[nextIdx], true, { slideCurrent: nextIdx + 2, slideTotal: activeTheme.theme.refs.length + 1, themeName: activeTheme.theme.name });
  }, [activeTheme, jumpToRef]);

  const handleOpenProjector = useCallback(() => {
    if (projectorChannel.isOpen() && activeTheme) {
      projectorChannel.closeWindow();
      setActiveTheme(null);
      notify('Presentación finalizada.', 'info');
      return;
    }
    if (!activeTheme && data.selectedVerse === null) {
      notify('Selecciona un versículo primero para proyectar.', 'warning');
      return;
    }
    const meta = activeTheme ? { slideCurrent: activeTheme.idx + 2, slideTotal: activeTheme.theme.refs.length + 1, themeName: activeTheme.theme.name } : undefined;
    if (!projectActiveVerse(undefined, meta)) {
      notify('Selecciona un versículo primero para proyectar.', 'warning');
      return;
    }
    projectorChannel.openWindow();
  }, [activeTheme, data.selectedVerse, projectActiveVerse, notify]);
  const handleSearch = async (e?: FormEvent) => {
    e?.preventDefault();
    setVisibleHits(50);
    await searchBible(query);
    if (/^\d?\s*[A-Za-zÁÉÍÓÚáéíóúñÑ.]+\s+\d+/.test(query.trim())) setSearchModal(false);
  };
  const openSearch = useCallback(() => {
    setQuery('');
    setVisibleHits(50);
    void searchBible('');
    setSearchModal(true);
  }, [searchBible]);
  const closeSearch = useCallback(() => {
    setSearchModal(false);
    setQuery('');
    setVisibleHits(50);
    void searchBible('');
  }, [searchBible]);
  const clearSearch = () => {
    setQuery('');
    setVisibleHits(50);
    void searchBible('');
  };

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      const tag = target?.tagName;
      if (e.isComposing || e.ctrlKey || e.metaKey || e.altKey || e.shiftKey || e.getModifierState('Control') || e.getModifierState('Meta') || e.getModifierState('Alt') || tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || target?.isContentEditable || !chapter) return;
      if (e.key === 'Escape') { selectVerse(null, false); setToolsOpen(false); setSearchModal(false); setVersionModal(null); setNavModal(null); return; }
      if (document.querySelector('.modal-backdrop')) return;
      const k = e.key.toLowerCase();
      if (e.key === 'ArrowDown') { e.preventDefault(); selectVerse(Math.min((data.selectedVerse ?? 0) + 1, chapter.verses.length), true); }
      else if (e.key === 'ArrowUp') { e.preventDefault(); selectVerse(Math.max((data.selectedVerse ?? 2) - 1, 1), true); }
      else if (e.key === 'ArrowRight') {
        e.preventDefault();
        if (activeTheme) moveThemeQuote(1);
        else if (data.selectedChapter < chapter.totalChapters) selectChapter(data.selectedChapter + 1, true);
      } else if (e.key === 'ArrowLeft') {
        e.preventDefault();
        if (activeTheme) moveThemeQuote(-1);
        else if (data.selectedChapter > 1) selectChapter(data.selectedChapter - 1, true);
      } else if (k === 'p') { e.preventDefault(); handleOpenProjector(); }
      else if (k === 'l') { e.preventDefault(); toggleSpeech(); }
      else if (k === 'r') { e.preventDefault(); loadChapter(rpspToday.book, rpspToday.chapter, data.selectedVersion, null); }
      else if (k === 't') { e.preventDefault(); setThemesModal((o) => !o); }
      else if (k === 'm') { e.preventDefault(); setStudyModal((o) => !o); }
      else if (k === 'b') { e.preventDefault(); openSearch(); }
      else if (k === 'n' && data.selectedVerse) {
        e.preventDefault();
        const key = `${data.selectedBook}_${data.selectedChapter}_${data.selectedVerse}`;
        setNoteDraft(data.highlights[key]?.note ?? '');
        setVerseOptionsNum(data.selectedVerse);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    const unsub = projectorChannel.subscribeCommands((cmd) => {
      if (cmd === 'close') {
        setActiveTheme(null);
        notify('Presentación finalizada.', 'info');
        return;
      }
      if (!chapter) return;
      const latestType = projectorChannel.getLatest().type;
      if (latestType === 'hymn' || latestType === 'hymn-cover' || latestType === 'youtube-video') return;
      if (activeTheme) moveThemeQuote(cmd === 'next' ? 1 : -1);
      else selectVerse(cmd === 'next' ? Math.min((data.selectedVerse ?? 0) + 1, chapter.verses.length) : Math.max((data.selectedVerse ?? 2) - 1, 1), true);
    });
    return () => { window.removeEventListener('keydown', onKeyDown); unsub(); };
  }, [activeTheme, chapter, data.highlights, data.selectedBook, data.selectedChapter, data.selectedVerse, data.selectedVersion, handleOpenProjector, loadChapter, moveThemeQuote, notify, openSearch, rpspToday.book, rpspToday.chapter, selectChapter, selectVerse, toggleSpeech]);

  useEffect(() => {
    if (!data.selectedVerse) return;
    document.querySelector(`[data-verse="${data.selectedVerse}"]`)?.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
  }, [data.selectedVerse]);

  const filteredBooks = bookFilter
    ? data.books.filter((b) => b.displayName.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().includes(bookFilter.toLowerCase()))
    : data.books;
  const searchNeedle = query.trim().normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
  const matchingBooks = searchNeedle
    ? data.books.filter((b) => b.displayName.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().includes(searchNeedle)).slice(0, 6)
    : [];

  return (
    <>
      <div className="page-header">
        <h2>Santa Biblia</h2>
        <div className="row-gap bible-toolbar-actions">
          <button type="button" aria-label="Buscar en Biblia" className="btn-secondary bible-search-action" onClick={openSearch}><Search size={16} /></button>
          <button type="button" className="btn-secondary version-pill" onClick={() => setVersionModal('primary')}>
            <Globe size={14} /><span>{currentVersionBadge}</span>
          </button>
          <button
            type="button"
            aria-label="Comparar versiones"
            title={data.compareVersion ? `Comparando con ${compareVersionBadge} (clic para cambiar)` : 'Comparar dos versiones'}
            className={`btn-secondary version-pill ${data.compareVersion ? 'active' : ''}`}
            onClick={() => setVersionModal('compare')}
          >
            <Columns2 size={14} />
            {compareVersionBadge && <span>{compareVersionBadge}</span>}
          </button>
          <div className="tools-menu-wrap" ref={toolsMenuRef}>
            <button type="button" data-tour="bible-tools" aria-label="Herramientas" className="btn-secondary" onClick={() => setToolsOpen((o) => !o)}><MoreHorizontal size={16} /></button>
            {toolsOpen && (
              <div className="tools-menu" onClick={() => setToolsOpen(false)}>
                <button type="button" className="tools-item" onClick={() => toggleSpeech()}>{data.isSpeaking ? <Square size={15} /> : <Volume2 size={15} />}<span>{data.isSpeaking ? 'Detener lectura (L)' : 'Escuchar lectura (L)'}</span></button>
                <button type="button" className="tools-item" onClick={() => loadChapter(rpspToday.book, rpspToday.chapter, data.selectedVersion, null)}><Calendar size={15} /><span>RPSP: {rpspToday.name} {rpspToday.chapter} (R)</span></button>
                <button type="button" className="tools-item" onClick={toggleStudied}><CheckCircle2 size={15} /><span>{isStudied ? 'Desmarcar Estudiado' : 'Marcar como Estudiado'}</span></button>
                <button type="button" className="tools-item" onClick={handleOpenProjector}><MonitorPlay size={15} /><span>Modo Presentación (P)</span></button>
                <button type="button" className="tools-item" onClick={() => setThemesModal(true)}><BookMarked size={15} /><span>Temas Bíblicos (T)</span></button>
                <button type="button" className="tools-item" onClick={() => setStudyModal(true)}><FolderKanban size={15} /><span>Centro de Estudio (M)</span></button>
              </div>
            )}
          </div>
        </div>
      </div>

      {versionModal && (
        <div className="modal-backdrop" onClick={() => setVersionModal(null)}>
          <div className="modal-card" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header row-between">
              <h3>{versionModal === 'compare' ? 'Comparar con versión' : 'Versión de la Biblia'}</h3>
              {versionModal === 'compare' && data.compareVersion && (
                <button type="button" className="btn-secondary" onClick={() => { void setCompareVersion(null); setVersionModal(null); }}>Quitar comparación</button>
              )}
            </div>
            <div className="modal-body col-gap">
              {BIBLE_VERSIONS.map((v) => {
                const active = versionModal === 'compare' ? data.compareVersion === v.id : data.selectedVersion === v.id;
                return (
                  <div key={v.id} className={`study-row-card ${active ? 'active' : ''}`}>
                    <button type="button" className="study-item-btn" onClick={() => {
                      const warn = getVersionTestamentWarning(v.id, data.selectedBook);
                      if (warn) notify(warn, 'warning');
                      if (versionModal === 'compare') void setCompareVersion(v.id);
                      else selectVersion(v.id);
                      setVersionModal(null);
                    }}>
                      <span>{v.label}</span>
                      <span className="status-badge">{v.bolls}</span>
                    </button>
                    {v.source === 'bolls' && (
                      <DownloadVersionButton
                        label={v.bolls}
                        downloaded={downloadedVersions.includes(v.id)}
                        onDownload={(onProgress) => downloadVersion(v.id, onProgress)}
                        onRemove={() => removeOfflineVersion(v.id)}
                        onNotify={notify}
                      />
                    )}
                  </div>
                );
              })}
            </div>
            <div className="row-end"><button type="button" className="btn-secondary" onClick={() => setVersionModal(null)}>Cerrar</button></div>
          </div>
        </div>
      )}

      {searchModal && (
        <div className="modal-backdrop bible-command-backdrop" onClick={closeSearch}>
          <div className="bible-command" role="dialog" aria-modal="true" aria-label="Buscar en la Biblia" onClick={(e) => e.stopPropagation()} onKeyDown={(e) => {
            if (e.key === 'Escape') { e.preventDefault(); closeSearch(); }
          }}>
            <form className="bible-command-search" onSubmit={handleSearch}>
              <Search size={20} aria-hidden="true" />
              <input
                autoFocus
                type="search"
                aria-label="Cita o palabra clave"
                placeholder="Cita (ej. Juan 3:16) o palabra clave..."
                value={query}
                onChange={(e) => { setQuery(e.target.value); setVisibleHits(50); void searchBible(''); }}
              />
              {query && <button type="button" className="bible-command-icon" aria-label="Limpiar búsqueda" onClick={clearSearch}><X size={18} /></button>}
              <button type="button" className="bible-command-icon" aria-label="Cerrar búsqueda" onClick={closeSearch}><X size={18} /></button>
            </form>
            {query.trim() ? (
              <div className="bible-command-results">
                {matchingBooks.length > 0 && (
                  <div className="bible-command-recents">
                    <span className="bible-command-label">Libros</span>
                    {matchingBooks.map((book) => (
                      <button key={book.fileName} type="button" className="chip-btn" onClick={() => { loadChapter(book.fileName, 1, data.selectedVersion); closeSearch(); }}>
                        {book.displayName}
                      </button>
                    ))}
                  </div>
                )}
                {isLoading && <p className="bible-command-message">Buscando...</p>}
                {!isLoading && error && <p className="bible-command-message" role="status">{error}</p>}
                {data.searchHits.slice(0, visibleHits).map((hit, idx) => (
                  <button key={`${hit.bookFileName}-${hit.chapter}-${hit.verse}-${idx}`} type="button" className="bible-command-result" onClick={() => { loadChapter(hit.bookFileName, hit.chapter, data.selectedVersion, hit.verse, true); closeSearch(); }}>
                    <span className="status-badge">{hit.bookName} {hit.chapter}:{hit.verse}</span>
                    <span>{hit.text}</span>
                  </button>
                ))}
                {!isLoading && data.searchHits.length === 0 && !error && <p className="bible-command-message">Presiona Enter para buscar.</p>}
                {visibleHits < data.searchHits.length && (
                  <div className="row-end"><button type="button" className="btn-secondary" onClick={() => setVisibleHits((v) => v + 50)}>Ver más resultados</button></div>
                )}
              </div>
            ) : (
              <div className="bible-command-recents">
                <span className="bible-command-label">Capítulos recientes</span>
                {data.recents.length ? data.recents.map((recent) => (
                  <button key={`${recent.bookFileName}-${recent.chapter}`} type="button" className="chip-btn" onClick={() => { loadChapter(recent.bookFileName, recent.chapter, data.selectedVersion); closeSearch(); }}>
                    {recent.bookName} {recent.chapter}
                  </button>
                )) : <p className="bible-command-message">Tus capítulos recientes aparecerán aquí.</p>}
              </div>
            )}
          </div>
        </div>
      )}

      {navModal && (
        <div className="modal-backdrop" onClick={() => setNavModal(null)}>
          <div className="modal-card modal-wide" onClick={(e) => e.stopPropagation()}>
            <div className="day-tabs nav-modal-tabs">
              <button type="button" className={`day-tab ${navModal === 'books' ? 'active' : ''}`} onClick={() => setNavModal('books')}>Libro: {chapter?.bookName ?? '...'}</button>
              <button type="button" className={`day-tab ${navModal === 'chapters' ? 'active' : ''}`} onClick={() => setNavModal('chapters')}>Capítulo {data.selectedChapter}</button>
              <button type="button" className={`day-tab ${navModal === 'verses' ? 'active' : ''}`} onClick={() => setNavModal('verses')}>{data.selectedVerse ? `Versículo ${data.selectedVerse}` : 'Versículo'}</button>
            </div>
            {navModal === 'books' ? (
              <>
                <input type="search" className="form-input" placeholder="Filtrar libro..." value={bookFilter} onChange={(e) => setBookFilter(e.target.value)} />
                <div className="modal-body col-gap">
                  {filteredBooks.map((b) => (
                    <button key={b.fileName} type="button" className="study-row-card" onClick={() => { selectBook(b.fileName); setBookFilter(''); setNavModal('chapters'); }}>
                      <span>{b.displayName}</span>
                      <span className="status-badge">{b.chapters} caps.</span>
                    </button>
                  ))}
                </div>
              </>
            ) : navModal === 'chapters' ? (
              <div className="modal-body chapter-grid">
                {chaptersList.map((n) => (
                  <button key={n} type="button" className={`chapter-cell ${data.selectedChapter === n ? 'active' : ''}`} onClick={() => { selectChapter(n); setNavModal('verses'); }}>{n}</button>
                ))}
              </div>
            ) : (
              <div className="modal-body chapter-grid">
                {versesList.map((n) => (
                  <button key={n} type="button" className={`chapter-cell ${data.selectedVerse === n ? 'active' : ''}`} onClick={() => { selectVerse(n, true); setNavModal(null); }}>{n}</button>
                ))}
              </div>
            )}
            <div className="row-end"><button type="button" className="btn-secondary" onClick={() => setNavModal(null)}>Cerrar</button></div>
          </div>
        </div>
      )}

      {verseOptionsNum !== null && (
        <div className="modal-backdrop" onClick={() => setVerseOptionsNum(null)}>
          <div className="modal-card" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header"><h3>Opciones de Versículo ({chapter?.bookName} {data.selectedChapter}:{verseOptionsNum})</h3></div>
            <div className="color-palette">
              {HIGHLIGHT_PALETTE.map((c) => {
                const currentHex = resolveHighlightHex(data.highlights[`${data.selectedBook}_${data.selectedChapter}_${verseOptionsNum}`]?.color);
                const isSelected = currentHex?.toLowerCase() === c.color.toLowerCase();
                return (
                  <button key={c.color} type="button" title={c.label} aria-label={c.label} aria-pressed={isSelected} className={`color-dot ${isSelected ? 'active' : ''}`} data-hl={c.color} onClick={() => { toggleHighlight(verseOptionsNum, c.color); notify('Color aplicado.', 'success'); }} />
                );
              })}
              <button type="button" title="Quitar color" aria-label="Quitar color" className="btn-secondary" onClick={() => { toggleHighlight(verseOptionsNum, null); notify('Color quitado.', 'info'); }}><Eraser size={15} /></button>
            </div>
            <textarea className="lesson-note-box" placeholder="Escribe una nota para este versículo..." value={noteDraft} onChange={(e) => setNoteDraft(e.target.value)} />
            <div className="row-between verse-options-actions">
              <div className="row-gap">
                <button type="button" className="btn-secondary" onClick={() => {
                  const vText = chapter?.verses.find((v) => v.number === verseOptionsNum)?.text ?? '';
                  navigator.clipboard?.writeText(`«${vText}» — ${chapter?.bookName} ${data.selectedChapter}:${verseOptionsNum} (${data.selectedVersion.toUpperCase()})`);
                  notify('Versículo copiado.', 'success');
                }}><Copy size={14} /><span>Copiar</span></button>
                {window.matchMedia('(pointer: coarse)').matches && typeof navigator.share === 'function' && (
                  <button type="button" className="btn-secondary" onClick={() => {
                    const vText = chapter?.verses.find((v) => v.number === verseOptionsNum)?.text ?? '';
                    void navigator.share({ text: `«${vText}» — ${chapter?.bookName} ${data.selectedChapter}:${verseOptionsNum} (${data.selectedVersion.toUpperCase()})` }).catch(() => undefined);
                  }}><Send size={14} /><span>Compartir</span></button>
                )}
                <button type="button" className="btn-secondary" onClick={() => {
                  const verse = chapter?.verses.find((v) => v.number === verseOptionsNum);
                  if (verse) { projectActiveVerse(verse); projectorChannel.openWindow(); }
                  setVerseOptionsNum(null);
                }}><MonitorPlay size={14} /><span>Proyectar</span></button>
              </div>
              <div className="row-gap">
                <button type="button" className="btn-secondary" onClick={() => setVerseOptionsNum(null)}>Cerrar</button>
                <button type="button" className="btn-primary" onClick={() => { saveVerseNote(verseOptionsNum, noteDraft); setVerseOptionsNum(null); notify('Nota guardada.', 'success'); }}>Guardar nota</button>
              </div>
            </div>
          </div>
        </div>
      )}

      <ThemesDialog
        open={themesModal}
        activeThemeId={activeTheme?.theme.id}
        onClose={() => setThemesModal(false)}
        onNotify={notify}
        onToggleTheme={(theme) => {
          if (activeTheme?.theme.id === theme.id) { setActiveTheme(null); notify('Tema desactivado.', 'info'); }
          else if (theme.refs.length > 0) {
            setActiveTheme({ theme, idx: -1 });
            projectorChannel.send({ type: 'theme-cover', title: theme.name, slideCurrent: 1, slideTotal: theme.refs.length + 1, themeName: theme.name });
            projectorChannel.openWindow();
            notify(`Presentando "${theme.name}" (1/${theme.refs.length + 1}).`, 'success');
          }
        }}
        onSelectThemeQuote={(theme, refText) => {
          const idx = Math.max(0, theme.refs.indexOf(refText));
          setActiveTheme({ theme, idx });
          jumpToRef(refText, true, { slideCurrent: idx + 2, slideTotal: theme.refs.length + 1, themeName: theme.name });
        }}
      />
      <StudyCenterDialog open={studyModal} books={data.books} highlights={data.highlights} studiedChapters={studied} onClose={() => setStudyModal(false)} onJumpTo={(b, c, v) => loadChapter(b, c, data.selectedVersion, v)} onDeleteEntry={removeHighlightEntry} />

      <SnackBarFormat message={error || toast.message} type={error ? 'error' : toast.type} />

      <ContainerFormat variant="flat">
        {!verseHintSeen && (
          <div className="question-card row-between verse-hint-banner mb-20">
            <p>Nota: Haz doble toque en un versículo para resaltarlo, agregar una nota o proyectarlo.</p>
            <button type="button" className="btn-primary" onClick={dismissVerseHint}>Entendido</button>
          </div>
        )}
        {isLoading && !chapter && (
          <div className="col-gap" aria-busy="true" aria-label="Cargando capítulo">
            {[1, 2, 3, 4].map((i) => <div key={i} className="skeleton-card"><div className="skeleton-line short" /><div className="skeleton-line" /><div className="skeleton-line medium" /></div>)}
          </div>
        )}
        {chapter && !data.compareChapterData && (
          <div key={`${data.selectedBook}_${data.selectedChapter}_${data.selectedVersion}`} className={`bible-verses ${swipe.animClass}`} onTouchStart={swipe.onTouchStart} onTouchEnd={swipe.onTouchEnd}>
            {chapter.verses.length === 0 ? (
              <p className="bible-empty-notice">{getVersionTestamentWarning(data.selectedVersion, data.selectedBook) ?? 'No hay versículos disponibles para este capítulo en esta versión.'}</p>
            ) : chapter.verses.map((v) => {
              const key = `${data.selectedBook}_${data.selectedChapter}_${v.number}`;
              const hl = data.highlights[key];
              const hex = resolveHighlightHex(hl?.color);
              const classes = ['bible-verse', data.selectedVerse === v.number ? 'selected' : ''].filter(Boolean).join(' ');
              return (
                <div key={v.id} data-verse={v.number}>
                  {v.study && <h3 className="bible-study-title">{v.study}</h3>}
                  <p
                    className={classes}
                    data-hl={hex ?? undefined}
                    onClick={() => selectVerse(data.selectedVerse === v.number ? null : v.number, true)}
                    onDoubleClick={() => { setNoteDraft(hl?.note ?? ''); setVerseOptionsNum(v.number); }}
                  >
                    <span className="bible-verse-num">{v.number}</span>
                    {hl?.note && <button type="button" className="btn-secondary verse-note-btn" title="Ver o editar nota" aria-label="Ver o editar nota" onClick={(e) => { e.stopPropagation(); setNoteDraft(hl.note ?? ''); setVerseOptionsNum(v.number); }}><Pencil size={11} /></button>}
                    <span>{v.text}</span>
                  </p>
                </div>
              );
            })}
          </div>
        )}
        {chapter && data.compareChapterData && (() => {
          const primaryEmpty = chapter.verses.length === 0 ? (getVersionTestamentWarning(data.selectedVersion, data.selectedBook) ?? 'Sin contenido en esta versión.') : null;
          const compareEmpty = data.compareChapterData.verses.length === 0 ? (getVersionTestamentWarning(data.compareVersion ?? '', data.selectedBook) ?? 'Sin contenido en esta versión.') : null;
          const renderVerse = (v: typeof chapter.verses[number], badge: string, primary: boolean) => {
            const key = `${data.selectedBook}_${data.selectedChapter}_${v.number}`;
            const hl = data.highlights[key];
            const hex = resolveHighlightHex(hl?.color);
            const classes = ['bible-verse', data.selectedVerse === v.number ? 'selected' : ''].filter(Boolean).join(' ');
            return (
              <div key={`${badge}_${v.id}`} data-verse={primary ? v.number : undefined} data-split-verse={v.number}>
                {v.study && <h3 className="bible-study-title">{v.study}</h3>}
                <p
                  className={classes}
                  data-hl={hex ?? undefined}
                  onClick={() => selectVerse(data.selectedVerse === v.number ? null : v.number, true)}
                  onDoubleClick={() => { setNoteDraft(hl?.note ?? ''); setVerseOptionsNum(v.number); }}
                >
                  <span className="bible-verse-num">{v.number}</span>
                  {primary && hl?.note && <button type="button" className="btn-secondary verse-note-btn" title="Ver o editar nota" aria-label="Ver o editar nota" onClick={(e) => { e.stopPropagation(); setNoteDraft(hl.note ?? ''); setVerseOptionsNum(v.number); }}><Pencil size={11} /></button>}
                  <span>{v.text}</span>
                </p>
              </div>
            );
          };

          const desktopRows = chapter.verses.length > 0 ? chapter.verses : data.compareChapterData.verses;

          return (
            <>
              <div className={`bible-verses bible-compare-desktop ${swipe.animClass}`} onTouchStart={swipe.onTouchStart} onTouchEnd={swipe.onTouchEnd}>
                <div className="bible-compare-headers">
                  <div className="bible-compare-header"><span className="status-badge">{currentVersionBadge}</span></div>
                  <div className="bible-compare-header">
                    <span className="status-badge">{compareVersionBadge}</span>
                    <button type="button" aria-label="Cerrar comparación" className="bible-command-icon" onClick={() => void setCompareVersion(null)}><X size={14} /></button>
                  </div>
                </div>
                {(primaryEmpty || compareEmpty) && (
                  <div className="bible-compare-row">
                    <div className="bible-compare-cell">{primaryEmpty && <p className="bible-empty-notice">{primaryEmpty}</p>}</div>
                    <div className="bible-compare-cell">{compareEmpty && <p className="bible-empty-notice">{compareEmpty}</p>}</div>
                  </div>
                )}
                {desktopRows.map((v) => {
                  const mainV = chapter.verses.find((x) => x.number === v.number);
                  const compV = data.compareChapterData?.verses.find((x) => x.number === v.number);
                  return (
                    <div key={v.id} className="bible-compare-row">
                      <div className="bible-compare-cell">{mainV ? renderVerse(mainV, currentVersionBadge, true) : null}</div>
                      <div className="bible-compare-cell">{compV ? renderVerse(compV, compareVersionBadge, false) : null}</div>
                    </div>
                  );
                })}
              </div>

              <div className="bible-compare-split">
                <div className="bible-compare-pane">
                  <div className="bible-compare-header"><span className="status-badge">{currentVersionBadge}</span></div>
                  <div ref={paneTopRef} className="bible-verses bible-compare-pane-scroll" onScroll={() => syncPaneScroll('top')}>
                    {primaryEmpty ? <p className="bible-empty-notice">{primaryEmpty}</p> : chapter.verses.map((v) => renderVerse(v, currentVersionBadge, true))}
                  </div>
                </div>
                <div className="bible-compare-pane">
                  <div className="bible-compare-header">
                    <span className="status-badge">{compareVersionBadge}</span>
                    <button type="button" aria-label="Cerrar comparación" className="bible-command-icon" onClick={() => void setCompareVersion(null)}><X size={14} /></button>
                  </div>
                  <div ref={paneBottomRef} className="bible-verses bible-compare-pane-scroll" onScroll={() => syncPaneScroll('bottom')}>
                    {compareEmpty ? <p className="bible-empty-notice">{compareEmpty}</p> : data.compareChapterData.verses.map((v) => renderVerse(v, compareVersionBadge, false))}
                  </div>
                </div>
              </div>
            </>
          );
        })()}
      </ContainerFormat>

      <NavigationPillFormat
        title={chapter ? `${chapter.bookName} ${chapter.chapter}` : 'Biblia'}
        prevLabel="Capítulo anterior"
        nextLabel="Capítulo siguiente"
        prevDisabled={isLoading || data.selectedChapter <= 1}
        nextDisabled={isLoading || !chapter || data.selectedChapter >= chapter.totalChapters}
        onPrev={() => selectChapter(data.selectedChapter - 1)}
        onNext={() => selectChapter(data.selectedChapter + 1)}
        onOpen={() => setNavModal('chapters')}
      />

      {activeTheme && (
        <div className="theme-chain-bar">
          <div className="theme-chain-info">
            <div className="row-gap">
              <span className="status-badge">Presentando · {activeTheme.theme.name}</span>
              <span className="status-badge">{activeTheme.idx + 2} / {activeTheme.theme.refs.length + 1}</span>
            </div>
            <progress className="study-progress" value={activeTheme.idx + 2} max={activeTheme.theme.refs.length + 1} />
            {activeTheme.idx + 1 < activeTheme.theme.refs.length && (
              <p>Siguiente: <strong>{activeTheme.theme.refs[Math.max(0, activeTheme.idx + 1)]}</strong></p>
            )}
          </div>
          <div className="row-gap">
            <button type="button" className="btn-secondary" disabled={activeTheme.idx <= -1} onClick={() => moveThemeQuote(-1)}><ChevronLeft size={15} /></button>
            <button type="button" className="btn-secondary" disabled={activeTheme.idx >= activeTheme.theme.refs.length - 1} onClick={() => moveThemeQuote(1)}><ChevronRight size={15} /></button>
            <button type="button" className="btn-primary" onClick={handleOpenProjector}><MonitorPlay size={15} /><span>Proyectar</span></button>
            <button type="button" aria-label="Desactivar tema" className="btn-secondary" onClick={() => { setActiveTheme(null); notify('Tema desactivado.', 'info'); }}><X size={15} /></button>
          </div>
        </div>
      )}
    </>
  );
}
