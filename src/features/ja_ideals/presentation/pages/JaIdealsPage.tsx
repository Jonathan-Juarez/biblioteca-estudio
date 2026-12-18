import { useEffect, useRef, useState, type FormEvent, type PointerEvent as ReactPointerEvent } from 'react';
import { ContainerFormat } from '../../../../core/components/ContainerFormat';
import { SnackBarFormat } from '../../../../core/components/SnackBarFormat';
import { projectorChannel } from '../../../../core/realtime/projector_channel';
import { ChevronDown, Link2, MonitorPlay, Play, RotateCcw } from '../../../../core/theme/app_icon';
import { parseYouTubeVideoId } from '../../../../core/utils/youtube';
import { resolveIdealText, type JaCategoryId, type JaIdealGroup } from '../../domain/entities/JaIdeal';
import { useJaIdeals } from '../hooks/useJaIdeals';

// Pantalla de ideales JA con chips reordenables y proyección mixta (texto/video)
export function JaIdealsPage() {
  const { data, prefs, isLoading, error, clearError, setDivision, toggleCategory, reorderCategory, setVideoPref, buildSlides } = useJaIdeals();
  const [editingGroup, setEditingGroup] = useState<JaIdealGroup | null>(null);
  const [openMenuId, setOpenMenuId] = useState<JaCategoryId | null>(null);
  const [draggingId, setDraggingId] = useState<JaCategoryId | null>(null);
  const [videoDraft, setVideoDraft] = useState('');
  const [toast, setToast] = useState<{ message: string; type: 'success' | 'error' }>({ message: '', type: 'error' });
  const menuWrapRef = useRef<HTMLDivElement>(null);
  const dragRef = useRef<{ id: JaCategoryId; startX: number; startY: number; moved: boolean } | null>(null);

  useEffect(() => {
    if (!openMenuId) return;
    const onPointerDown = (event: PointerEvent) => {
      if (!menuWrapRef.current?.contains(event.target as Node)) setOpenMenuId(null);
    };
    window.addEventListener('pointerdown', onPointerDown);
    return () => window.removeEventListener('pointerdown', onPointerDown);
  }, [openMenuId]);

  const activeGroups = data.filter((group) => prefs.selectedIds.includes(group.id));
  const slides = buildSlides();

  const handleProjectAll = () => {
    if (slides.length === 0) {
      setToast({ message: 'Selecciona al menos un bloque para proyectar.', type: 'error' });
      return;
    }
    projectorChannel.send({ ...slides[0], slideCurrent: 1, slideTotal: slides.length, slides });
    projectorChannel.openWindow();
  };

  const openVideoEditor = (group: JaIdealGroup) => {
    const currentId = prefs.videos[group.id]?.videoId || group.defaultVideoId;
    setEditingGroup(group);
    setVideoDraft(currentId ? `https://www.youtube.com/watch?v=${currentId}` : '');
  };

  const saveVideoLink = (event: FormEvent) => {
    event.preventDefault();
    if (!editingGroup) return;
    const videoId = parseYouTubeVideoId(videoDraft);
    if (!videoId) {
      setToast({ message: 'Ingresa un enlace válido de YouTube.', type: 'error' });
      return;
    }
    setVideoPref(editingGroup.id, true, videoId);
    setEditingGroup(null);
    setToast({ message: `Video vinculado a ${editingGroup.chipLabel}.`, type: 'success' });
  };

  const toggleVideo = (group: JaIdealGroup) => {
    const current = prefs.videos[group.id];
    const resolvedId = current?.videoId || group.defaultVideoId;
    if (!current?.enabled && !resolvedId) { openVideoEditor(group); return; }
    setVideoPref(group.id, !current?.enabled);
  };

  const onChipPointerDown = (id: JaCategoryId, event: ReactPointerEvent<HTMLButtonElement>) => {
    dragRef.current = { id, startX: event.clientX, startY: event.clientY, moved: false };
    event.currentTarget.setPointerCapture(event.pointerId);
  };

  const onChipPointerMove = (event: ReactPointerEvent<HTMLButtonElement>) => {
    const drag = dragRef.current;
    if (!drag) return;
    if (!drag.moved && Math.hypot(event.clientX - drag.startX, event.clientY - drag.startY) > 8) {
      drag.moved = true;
      setDraggingId(drag.id);
    }
    if (!drag.moved) return;
    const target = document.elementFromPoint(event.clientX, event.clientY)?.closest<HTMLElement>('[data-ja-chip]');
    const targetId = target?.dataset.jaChip as JaCategoryId | undefined;
    if (targetId && targetId !== drag.id) reorderCategory(drag.id, targetId);
  };

  const onChipPointerUp = (id: JaCategoryId) => {
    const drag = dragRef.current;
    dragRef.current = null;
    setDraggingId(null);
    if (drag && !drag.moved) toggleCategory(id);
  };

  return (
    <>
      <div className="page-header">
        <h2>Lemas JA</h2>
        <div className="row-gap ja-header-actions">
          <div className="day-tabs ja-division-tabs" data-tour="ja-division" role="group" aria-label="División">
            <button type="button" title="División Interamericana (México, Centroamérica y Caribe)" className={`ja-chip ja-div-btn ${prefs.division === 'dia' ? 'active' : ''}`} onClick={() => setDivision('dia')}>DIA</button>
            <button type="button" title="División Sudamericana" className={`ja-chip ja-div-btn ${prefs.division === 'dsa' ? 'active' : ''}`} onClick={() => setDivision('dsa')}>DSA</button>
          </div>
          <button type="button" title="Proyectar las secciones seleccionadas en pantalla" className="btn-primary" disabled={slides.length === 0} onClick={handleProjectAll}>
            <MonitorPlay size={16} /><span>Proyectar{slides.length > 0 ? ` (${slides.length})` : ''}</span>
          </button>
        </div>
      </div>

      <ContainerFormat variant="primary" className="ja-toolbar">
        <span className="ja-order-hint">Arrastra para ordenar</span>
        <div className="ja-chips" data-tour="ja-chips" role="group" aria-label="Orden y selección de secciones">
          {data.map((group) => {
            const active = prefs.selectedIds.includes(group.id);
            return (
              <button
                key={group.id}
                type="button"
                data-ja-chip={group.id}
                aria-pressed={active}
                className={`ja-chip ${active ? 'active' : ''} ${draggingId === group.id ? 'dragging' : ''}`}
                onPointerDown={(e) => onChipPointerDown(group.id, e)}
                onPointerMove={onChipPointerMove}
                onPointerUp={() => onChipPointerUp(group.id)}
                onPointerCancel={() => { dragRef.current = null; setDraggingId(null); }}
              >
                <span className="ja-chip-grip" aria-hidden="true">⋮⋮</span>
                <span>{group.chipLabel}</span>
              </button>
            );
          })}
        </div>
      </ContainerFormat>

      {editingGroup && (
        <div className="modal-backdrop" onClick={() => setEditingGroup(null)}>
          <form className="modal-card" onClick={(event) => event.stopPropagation()} onSubmit={saveVideoLink}>
            <h3>Video de YouTube · {editingGroup.chipLabel}</h3>
            <input autoFocus type="url" className="form-input" placeholder="https://www.youtube.com/watch?v=..." value={videoDraft} onChange={(event) => setVideoDraft(event.target.value)} />
            <div className="row-between">
              <a className="btn-tertiary" href={`https://www.youtube.com/results?search_query=${encodeURIComponent(editingGroup.defaultYoutubeQuery)}`} target="_blank" rel="noopener noreferrer">
                <Play size={15} /><span>Buscar en YouTube</span>
              </a>
              <div className="row-gap">
                <button type="button" title="Descartar cambios" className="btn-secondary" onClick={() => setEditingGroup(null)}>Cancelar</button>
                <button type="submit" title="Guardar enlace de YouTube" className="btn-primary">Guardar enlace</button>
              </div>
            </div>
          </form>
        </div>
      )}

      {isLoading ? (
          <div className="col-gap" aria-busy="true" aria-label="Cargando ideales JA">
            {[1, 2, 3].map((i) => <div key={i} className="skeleton-card"><div className="skeleton-line short" /><div className="skeleton-line" /></div>)}
          </div>
        ) : activeGroups.length === 0 ? (
          <p>Selecciona uno o más chips arriba para armar tu presentación.</p>
        ) : (
          <div className="col-gap">
            {activeGroups.map((group, groupIndex) => {
              const video = prefs.videos[group.id];
              const resolvedId = video?.videoId || group.defaultVideoId;
              const isVideoOn = Boolean(video?.enabled && resolvedId);
              const isCustom = Boolean(video?.videoId && video.videoId !== group.defaultVideoId);
              const youtubeUrl = resolvedId
                ? `https://www.youtube.com/watch?v=${resolvedId}`
                : `https://www.youtube.com/results?search_query=${encodeURIComponent(group.defaultYoutubeQuery)}`;

              return (
                <section key={group.id} className="col-gap">
                  {groupIndex > 0 && <hr className="divider" />}
                  <div className="row-between row-wrap">
                    <div className="row-gap">
                      <img src={group.cover} alt={group.title} className="ja-section-icon" />
                      <h3>{group.title}</h3>
                    </div>
                    <div className="tools-menu-wrap" ref={openMenuId === group.id ? menuWrapRef : undefined}>
                      <div className="split-btn-group">
                        <button type="button" title={isVideoOn ? 'Desactivar video de YouTube en la presentación' : 'Incluir video de YouTube al final de esta sección'} className={`btn-secondary ja-video-btn ${isVideoOn ? 'active' : ''} split-btn-main`} onClick={() => toggleVideo(group)}>
                          <Play size={15} /><span>{isVideoOn ? 'Video activo' : 'Usar video'}</span>
                        </button>
                        <button type="button" title="Más opciones de video" aria-label={`Opciones de video para ${group.chipLabel}`} className={`btn-secondary ja-video-btn ${isVideoOn ? 'active' : ''} split-btn-caret`} onClick={() => setOpenMenuId((cur) => (cur === group.id ? null : group.id))}>
                          <ChevronDown size={15} />
                        </button>
                      </div>
                      {openMenuId === group.id && (
                        <div className="tools-menu" onClick={() => setOpenMenuId(null)}>
                          <a href={youtubeUrl} target="_blank" rel="noopener noreferrer" className="tools-item">
                            <Play size={15} /><span>Ver en YouTube</span>
                          </a>
                          <button type="button" title="Pegar otro enlace de YouTube" className="tools-item" onClick={() => openVideoEditor(group)}>
                            <Link2 size={15} /><span>Cambiar video</span>
                          </button>
                          {isCustom && (
                            <button type="button" title="Volver al video predeterminado" className="tools-item" onClick={() => setVideoPref(group.id, Boolean(video?.enabled && group.defaultVideoId), '')}>
                              <RotateCcw size={15} /><span>Restablecer video</span>
                            </button>
                          )}
                        </div>
                      )}
                    </div>
                  </div>
                  {group.items.map((item) => {
                    const text = resolveIdealText(item, prefs.division);
                    if (!text) return null;
                    const lines = text.split('\n').map((s) => s.trim()).filter(Boolean);
                    const isList = lines.length >= 4 && lines[0].endsWith(':');
                    return (
                      <ContainerFormat key={`${group.id}_${item.label}`} variant="primary" className="question-card">
                        <span className="card-eyebrow">{item.label}</span>
                        {isList ? (
                          <div className="ja-ideal-list-wrap">
                            <p className="ja-ideal-intro">{lines[0]}</p>
                            <ul className={`ja-ideal-list ${lines.length - 1 >= 5 ? 'two-cols' : ''}`}>
                              {lines.slice(1).map((line, idx) => <li key={idx}>{line}</li>)}
                            </ul>
                          </div>
                        ) : (
                          <p className="hymn-stanza">{text}</p>
                        )}
                      </ContainerFormat>
                    );
                  })}
                </section>
              );
            })}
          </div>
        )}

      <SnackBarFormat message={error || toast.message} type={error ? 'error' : toast.type} onClose={() => { clearError(); setToast({ message: '', type: 'error' }); }} />
    </>
  );
}
