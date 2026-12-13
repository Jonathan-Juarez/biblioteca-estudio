import { useCallback, useEffect, useRef, useState, type TouchEvent } from 'react';
import { ChevronLeft, ChevronRight, Maximize2 } from 'lucide-react';
import { projectorChannel } from '../../../../core/realtime/projector_channel';
import { settingsLocalSource } from '../../../settings/data/sources/settings_local_source';
import { getProjectorFontSize } from '../../domain/projector_scale';
import { useYouTubeProjector } from '../hooks/useYouTubeProjector';
import { useProjector } from '../hooks/useProjector';

// Vista independiente de proyección con Web Lock, overlay de 1 gesto y animación
export function ProjectorPage() {
  const { data } = useProjector();
  const contentRef = useRef<HTMLParagraphElement>(null);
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

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.ctrlKey || e.metaKey || e.altKey || e.key === 'F11') return;
      if (e.key === 'ArrowRight' || e.key === 'ArrowDown') { e.preventDefault(); projectorChannel.sendCommand('next'); }
      else if (e.key === 'ArrowLeft' || e.key === 'ArrowUp') { e.preventDefault(); projectorChannel.sendCommand('prev'); }
      else if (e.key.toLowerCase() === 'b') setIsBlackout((value) => !value);
      else if (e.key === '+') setBaseSize((value) => value + 4);
      else if (e.key === '-') setBaseSize((value) => Math.max(24, value - 4));
      else if (e.key.toLowerCase() === 'p') { projectorChannel.sendCommand('close'); window.close(); }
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
  }, [toggleFullscreen]);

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
      if (!contentRef.current || !data.content) return;
      contentRef.current.style.fontSize = `${getProjectorFontSize(data.content, baseSize)}px`;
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
    projectorChannel.sendCommand(dx < 0 ? 'next' : 'prev');
  };

  const hasSlides = Boolean(data.slideCurrent && data.slideTotal && data.slideTotal > 0);
  const reference = data.reference && data.versionLabel ? `${data.reference} (${data.versionLabel})` : data.reference;
  const slideKey = `${data.type}_${data.slideCurrent ?? 0}_${data.reference ?? data.title ?? ''}`;

  return (
    <div className={`projector-shell ${isBlackout || data.isBlackout ? 'projector-blackout' : ''}`} onDoubleClick={toggleFullscreen} onTouchStart={onTouchStart} onTouchEnd={onTouchEnd}>
      {!isBlackout && !data.isBlackout && data.type !== 'youtube-video' && (
        <div key={slideKey} className="projector-slide-anim">
          {data.type === 'theme-cover' && <h2 className="projector-theme-cover">{data.title}</h2>}
          {data.type === 'hymn-cover' && (
            <div className="projector-hymn-cover">
              <span className="projector-hymn-num">{data.title?.match(/\d+/)?.[0]}</span>
              <span className="projector-hymn-divider" />
              <h2>{data.content}</h2>
            </div>
          )}
          {data.type === 'verse' && (
            <>
              {data.content && <p ref={contentRef} className="projector-verse-text">{data.content}</p>}
              {reference && <span className="projector-ref">{reference}</span>}
            </>
          )}
          {data.type === 'hymn' && (
            <>
              {data.content && <p ref={contentRef} className="projector-verse-text projector-hymn-text">{data.content}</p>}
              {data.cornerBadge && <span className="projector-corner-badge">{data.cornerBadge}</span>}
            </>
          )}
        </div>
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
            <button type="button" aria-label="Diapositiva anterior" className="projector-nav-btn" onClick={() => projectorChannel.sendCommand('prev')}><ChevronLeft size={16} /></button>
            <span className="projector-slide-num">{data.slideCurrent} / {data.slideTotal}</span>
            <button type="button" aria-label="Diapositiva siguiente" className="projector-nav-btn" onClick={() => projectorChannel.sendCommand('next')}><ChevronRight size={16} /></button>
          </div>
        </div>
      )}
    </div>
  );
}
