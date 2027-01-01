import { useCallback, useEffect, useRef, useState, type TouchEvent } from 'react';
import { ChevronLeft, ChevronRight, Maximize2 } from '../../../../core/theme/app_icon';
import { projectorChannel } from '../../../../core/realtime/projector_channel';
import { settingsLocalSource } from '../../../settings/data/sources/settings_local_source';
import { getProjectorFontSize } from '../../domain/projector_scale';
import { useYouTubeProjector } from '../hooks/useYouTubeProjector';
import { useProjector } from '../hooks/useProjector';

// Vista independiente de proyección con Web Lock, overlay de 1 gesto y animación
export function ProjectorPage() {
  const { data, stepSlide } = useProjector();
  const contentRef = useRef<HTMLDivElement>(null);
  const touchStart = useRef<{ x: number; y: number } | null>(null);
  const [videoElement, setVideoElement] = useState<HTMLElement | null>(null);
  const [baseSize, setBaseSize] = useState(() => data.type === 'hymn' ? 92 : 72);
  const [isFullscreen, setIsFullscreen] = useState(Boolean(document.fullscreenElement));
  const [isBlackout, setIsBlackout] = useState(false);
  const setVideoContainer = useCallback((element: HTMLDivElement | null) => setVideoElement(element), []);
  const { status: videoStatus, error: videoError } = useYouTubeProjector(videoElement, data.type === 'youtube-video' ? data.videoId : undefined);
  const isTouchDevice = typeof window !== 'undefined' && (window.matchMedia('(pointer: coarse)').matches || window.innerWidth <= 768);

  const toggleFullscreen = useCallback(() => {
    if (document.fullscreenElement) void document.exitFullscreen?.();
    else void document.documentElement.requestFullscreen?.().catch(() => {});
  }, []);

  useEffect(() => {
    if (data.bgColor) document.documentElement.style.setProperty('--projector-solid-bg', data.bgColor);
    else document.documentElement.style.removeProperty('--projector-solid-bg');
  }, [data.bgColor]);

  useEffect(() => {
    const { projectorBg } = settingsLocalSource.read();
    const bgUrl = projectorBg.startsWith('data:') || projectorBg.startsWith('/') ? projectorBg : `/data/backgrounds/${projectorBg}`;
    document.documentElement.style.setProperty('--projector-bg', `url('${bgUrl}')`);
    const releaseLock = projectorChannel.acquireLock();

    const onFullscreen = () => {
      const active = Boolean(document.fullscreenElement);
      setIsFullscreen(active);
      projectorChannel.notifyPresence('fullscreen', active);
    };
    document.addEventListener('fullscreenchange', onFullscreen);

    const unsubCmds = projectorChannel.subscribeCommands((cmd) => {
      if (cmd === 'close') window.close();
    });

    const canStepHere = () => isTouchDevice || Boolean(document.fullscreenElement) || data.type === 'youtube-video';
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.isComposing || e.ctrlKey || e.metaKey || e.altKey || e.getModifierState('Control') || e.getModifierState('Meta') || e.getModifierState('Alt') || e.key === 'F11') return;
      if (e.key === 'ArrowRight' || e.key === 'ArrowDown') { e.preventDefault(); if (canStepHere()) stepSlide(1); }
      else if (e.key === 'ArrowLeft' || e.key === 'ArrowUp') { e.preventDefault(); if (canStepHere()) stepSlide(-1); }
      else if (!e.shiftKey && e.key.toLowerCase() === 'b') setIsBlackout((value) => !value);
      else if (e.key === '+') setBaseSize((value) => value + 4);
      else if (e.key === '-') setBaseSize((value) => Math.max(24, value - 4));
      else if (!e.shiftKey && e.key.toLowerCase() === 'p') { projectorChannel.sendCommand('close'); window.close(); }
      else if (e.key === 'Escape' && document.fullscreenElement) void document.exitFullscreen();
    };
    const onBeforeUnload = () => {
      releaseLock();
      projectorChannel.sendCommand('close');
    };
    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('pagehide', onBeforeUnload);
    window.addEventListener('beforeunload', onBeforeUnload);
    return () => {
      releaseLock();
      unsubCmds();
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('pagehide', onBeforeUnload);
      window.removeEventListener('beforeunload', onBeforeUnload);
      document.removeEventListener('fullscreenchange', onFullscreen);
    };
  }, [toggleFullscreen, stepSlide, isTouchDevice, data.type]);

  // En escritorio, el primer clic o tecla dentro de /projector activa pantalla completa
  useEffect(() => {
    if (isTouchDevice || isFullscreen || isBlackout || data.type === 'youtube-video') return;
    const enterOnGesture = (e: Event) => {
      if (document.fullscreenElement) return;
      if (e instanceof KeyboardEvent && (e.key === 'Escape' || e.ctrlKey || e.metaKey || e.altKey)) return;
      void document.documentElement.requestFullscreen?.().catch(() => {});
    };
    document.addEventListener('pointerdown', enterOnGesture, { capture: true });
    document.addEventListener('keydown', enterOnGesture, { capture: true });
    return () => {
      document.removeEventListener('pointerdown', enterOnGesture, { capture: true });
      document.removeEventListener('keydown', enterOnGesture, { capture: true });
    };
  }, [isTouchDevice, isFullscreen, isBlackout, data.type]);

  useEffect(() => {
    const resize = () => {
      const el = contentRef.current;
      if (!el || !data.content) return;
      let size = getProjectorFontSize(data.content, baseSize);
      el.style.fontSize = `${size}px`;
      if (window.innerWidth > 600) {
        const maxH = window.innerHeight * 0.72;
        while (el.scrollHeight > maxH && size > 16) {
          size -= 2;
          el.style.fontSize = `${size}px`;
        }
      }
    };
    resize();
    window.addEventListener('resize', resize);
    return () => window.removeEventListener('resize', resize);
  }, [data.content, baseSize]);

  const onTouchStart = (e: TouchEvent) => {
    const t = e.touches[0];
    if (t) touchStart.current = { x: t.clientX, y: t.clientY };
  };
  const onTouchEnd = (e: TouchEvent) => {
    const start = touchStart.current;
    const t = e.changedTouches[0];
    touchStart.current = null;
    if (!start || !t) return;
    const dx = t.clientX - start.x;
    const dy = t.clientY - start.y;
    if (Math.abs(dx) < 55 || Math.abs(dx) < Math.abs(dy) * 1.4) return;
    stepSlide(dx < 0 ? 1 : -1);
  };

  const hasSlides = Boolean(data.slideCurrent && data.slideTotal && data.slideTotal > 0);
  const reference = data.reference && data.versionLabel ? `${data.reference} (${data.versionLabel})` : data.reference;
  const slideKey = `${data.type}_${data.slideCurrent ?? 0}_${data.reference ?? data.title ?? ''}`;

  return (
    <div className={`projector-shell ${data.bgColor ? 'has-solid-bg' : ''} ${isBlackout || data.isBlackout ? 'projector-blackout' : ''}`} onDoubleClick={toggleFullscreen} onTouchStart={onTouchStart} onTouchEnd={onTouchEnd}>
      {!isBlackout && !data.isBlackout && data.type === 'hymn' && data.coverSrc && !data.content && (
        <img src={data.coverSrc} alt={data.title ?? ''} className="projector-slide-img" />
      )}
      {!isBlackout && !data.isBlackout && data.type !== 'youtube-video' && !(data.type === 'hymn' && data.coverSrc && !data.content) && data.bgSrc && (
        <img src={data.bgSrc} alt="" aria-hidden="true" className="projector-bg-cover" />
      )}
      {!isBlackout && !data.isBlackout && data.type !== 'youtube-video' && (
        <div key={slideKey} className="projector-slide-anim">
          {data.type === 'theme-cover' && (
            <div className="projector-cover-wrap">
              {!data.bgSrc && data.coverSrc && <img src={data.coverSrc} alt={data.title ?? ''} className="projector-cover-img" />}
              <h2 className="projector-theme-cover">{data.title}</h2>
            </div>
          )}
          {data.type === 'hymn-cover' && (
            <div className="projector-hymn-cover">
              <span className="projector-hymn-num">{data.title?.match(/\d+/)?.[0]}</span>
              <span className="projector-hymn-divider" />
              <h2>{data.content}</h2>
            </div>
          )}
          {data.type === 'verse' && (() => {
            const lines = data.content ? data.content.split('\n').map((s) => s.trim()).filter(Boolean) : [];
            const isBulletedList = lines.length >= 4 && lines[0].endsWith(':');
            const isIdealSlide = Boolean(data.title && !reference);
            return (
              <>
                {isIdealSlide && <h2 className="projector-ideal-title">{data.title}</h2>}
                {data.content && (
                  <div ref={contentRef} className={`projector-verse-text ${isIdealSlide ? 'is-ideal' : ''} ${lines.length > 1 ? 'is-multiline' : ''}`}>
                    {isBulletedList ? (
                      <>
                        <p className="projector-list-intro">{lines[0]}</p>
                        <ul className={`projector-list ${lines.length - 1 >= 5 ? 'two-cols' : ''}`}>
                          {lines.slice(1).map((line, idx) => <li key={idx}>{line}</li>)}
                        </ul>
                      </>
                    ) : lines.length > 1 ? (
                      lines.map((line, idx) => <p key={idx} className="projector-para">{line}</p>)
                    ) : data.content}
                  </div>
                )}
                {reference && <span className="projector-ref">{reference}</span>}
              </>
            );
          })()}
          {data.type === 'hymn' && (
            <>
              {data.content && <p ref={contentRef} className="projector-verse-text projector-hymn-text">{data.content}</p>}
            </>
          )}
        </div>
      )}
      {!isBlackout && !data.isBlackout && data.type === 'hymn' && data.cornerBadge && (
        <span className="projector-corner-badge">{data.cornerBadge}</span>
      )}
      {!isBlackout && !data.isBlackout && data.type === 'youtube-video' && (
        <div className="projector-youtube-wrap">
          <div className="projector-youtube-player" ref={setVideoContainer} />
          {videoError && <p className="projector-media-error">{videoError}</p>}
          {!videoError && !videoStatus.isPlaying && <p className="projector-youtube-hint">Si la reproducción automática está bloqueada, presiona reproducir en el video.</p>}
        </div>
      )}
      {!isFullscreen && !isBlackout && data.type !== 'youtube-video' && (
        isTouchDevice ? (
          <button type="button" className="projector-fullscreen-pill row-gap" onClick={toggleFullscreen}>
            <Maximize2 size={14} /><span>Pantalla completa</span>
          </button>
        ) : (
          <div className="projector-fs-overlay">
            <div className="projector-fullscreen-pill row-gap">
              <Maximize2 size={15} /><span>Haz clic o presiona cualquier tecla para pantalla completa</span>
            </div>
          </div>
        )
      )}
      {hasSlides && (
        <div className="projector-progress-wrap">
          <div className="row-gap">
            <button type="button" aria-label="Diapositiva anterior" className="projector-nav-btn" onClick={() => { if (isTouchDevice || document.fullscreenElement || data.type === 'youtube-video') stepSlide(-1); }}><ChevronLeft size={16} /></button>
            <span className="projector-slide-num">{data.slideCurrent} / {data.slideTotal}</span>
            <button type="button" aria-label="Diapositiva siguiente" className="projector-nav-btn" onClick={() => { if (isTouchDevice || document.fullscreenElement || data.type === 'youtube-video') stepSlide(1); }}><ChevronRight size={16} /></button>
          </div>
        </div>
      )}
    </div>
  );
}
