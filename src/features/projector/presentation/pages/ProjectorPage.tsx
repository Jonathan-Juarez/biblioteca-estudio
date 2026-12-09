import { useCallback, useEffect, useRef, useState } from 'react';
import { projectorChannel } from '../../../../core/realtime/projector_channel';
import { settingsLocalSource } from '../../../settings/data/sources/settings_local_source';
import { getProjectorFontSize } from '../../domain/projector_scale';
import { useYouTubeProjector } from '../hooks/useYouTubeProjector';
import { useProjector } from '../hooks/useProjector';

// Vista independiente de proyección con fondo, barra de progreso de tema y teclado
export function ProjectorPage() {
  const { data } = useProjector();
  const contentRef = useRef<HTMLParagraphElement>(null);
  const [videoElement, setVideoElement] = useState<HTMLElement | null>(null);
  const [baseSize, setBaseSize] = useState(() => data.type === 'hymn' ? 92 : 72);
  const [isFullscreen, setIsFullscreen] = useState(Boolean(document.fullscreenElement));
  const [showFsHint, setShowFsHint] = useState(() => !document.fullscreenElement);
  const [isBlackout, setIsBlackout] = useState(false);
  const setVideoContainer = useCallback((element: HTMLDivElement | null) => setVideoElement(element), []);
  const { status: videoStatus, error: videoError } = useYouTubeProjector(videoElement, data.type === 'youtube-video' ? data.videoId : undefined);

  const toggleFullscreen = () => {
    if (document.fullscreenElement) document.exitFullscreen?.();
    else document.documentElement.requestFullscreen?.().catch(() => {});
  };

  useEffect(() => {
    const { projectorBg } = settingsLocalSource.read();
    const bgUrl = projectorBg.startsWith('data:') || projectorBg.startsWith('/') ? projectorBg : `/data/backgrounds/${projectorBg}`;
    document.documentElement.style.setProperty('--projector-bg', `url('${bgUrl}')`);
    const onFullscreen = () => {
      const active = Boolean(document.fullscreenElement);
      setIsFullscreen(active);
      if (active) setShowFsHint(false);
    };
    document.addEventListener('fullscreenchange', onFullscreen);
    const hintTimer = window.setTimeout(() => setShowFsHint(false), 4000);

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'ArrowRight' || e.key === 'ArrowDown') { e.preventDefault(); projectorChannel.sendCommand('next'); }
      else if (e.key === 'ArrowLeft' || e.key === 'ArrowUp') { e.preventDefault(); projectorChannel.sendCommand('prev'); }
      else if (e.key === 'F11') { e.preventDefault(); toggleFullscreen(); }
      else if (e.key.toLowerCase() === 'b') setIsBlackout((value) => !value);
      else if (e.key === '+') setBaseSize((value) => value + 4);
      else if (e.key === '-') setBaseSize((value) => Math.max(24, value - 4));
      else if (e.key.toLowerCase() === 'p') { projectorChannel.sendCommand('close'); window.close(); }
      else if (e.key === 'Escape' && document.fullscreenElement) void document.exitFullscreen();
    };
    const onBeforeUnload = () => projectorChannel.sendCommand('close');
    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('beforeunload', onBeforeUnload);
    return () => {
      window.clearTimeout(hintTimer);
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('beforeunload', onBeforeUnload);
      document.removeEventListener('fullscreenchange', onFullscreen);
    };
  }, []);

  useEffect(() => {
    const resize = () => {
      if (!contentRef.current || !data.content) return;
      contentRef.current.style.fontSize = `${getProjectorFontSize(data.content, baseSize)}px`;
    };
    resize();
    window.addEventListener('resize', resize);
    return () => window.removeEventListener('resize', resize);
  }, [data.content, baseSize]);

  const hasSlides = Boolean(data.slideCurrent && data.slideTotal && data.slideTotal > 0);
  const reference = data.reference && data.versionLabel ? `${data.reference} (${data.versionLabel})` : data.reference;

  return (
    <div className={`projector-shell ${isBlackout || data.isBlackout ? 'projector-blackout' : ''}`} onDoubleClick={toggleFullscreen}>
      {!isBlackout && !data.isBlackout && data.type === 'theme-cover' && <h2 className="projector-theme-cover">{data.title}</h2>}
      {!isBlackout && !data.isBlackout && data.type === 'hymn-cover' && (
        <div className="projector-hymn-cover">
          <span className="projector-hymn-num">{data.title?.match(/\d+/)?.[0]}</span>
          <span className="projector-hymn-divider" />
          <h2>{data.content}</h2>
        </div>
      )}
      {!isBlackout && !data.isBlackout && data.type === 'verse' && (
        <>
          {data.content && <p ref={contentRef} className="projector-verse-text">{data.content}</p>}
          {reference && <span className="projector-ref">{reference}</span>}
        </>
      )}
      {!isBlackout && !data.isBlackout && data.type === 'hymn' && (
        <>
          {data.content && <p ref={contentRef} className="projector-verse-text projector-hymn-text">{data.content}</p>}
          {data.cornerBadge && <span className="projector-corner-badge">{data.cornerBadge}</span>}
        </>
      )}
      {!isBlackout && !data.isBlackout && data.type === 'youtube-video' && (
        <div className="projector-youtube-wrap">
          <div className="projector-youtube-player" ref={setVideoContainer} />
          {videoError && <p className="projector-media-error">{videoError}</p>}
          {!videoError && !videoStatus.isPlaying && <p className="projector-youtube-hint">Si la reproducción automática está bloqueada, presiona reproducir en el video.</p>}
        </div>
      )}
      {showFsHint && !isFullscreen && !isBlackout && data.type !== 'youtube-video' && (
        <button type="button" className="projector-fullscreen-pill" onClick={toggleFullscreen}>Doble clic o F11 para pantalla completa</button>
      )}
      {hasSlides && (
        <div className="projector-progress-wrap">
          <span className="projector-slide-num">{data.slideCurrent} / {data.slideTotal}</span>
        </div>
      )}
    </div>
  );
}
