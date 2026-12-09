import type { YouTubePlayerHandle, YouTubePlayerStatus } from '../../domain/entities/YouTubePlayer';

interface YouTubePlayerApi {
  playVideo(): void;
  pauseVideo(): void;
  loadVideoById(videoId: string): void;
  seekTo(seconds: number, allowSeekAhead: boolean): void;
  setVolume(volume: number): void;
  getCurrentTime(): number;
  getDuration(): number;
  getPlayerState(): number;
  destroy(): void;
}

interface YouTubeApi {
  Player: new (element: HTMLElement, options: Record<string, unknown>) => YouTubePlayerApi;
  PlayerState: { PLAYING: number };
}

declare global {
  interface Window {
    YT?: YouTubeApi;
    onYouTubeIframeAPIReady?: () => void;
  }
}

let apiPromise: Promise<YouTubeApi> | null = null;

function loadYouTubeApi(): Promise<YouTubeApi> {
  if (window.YT?.Player) return Promise.resolve(window.YT);
  if (apiPromise) return apiPromise;
  const loading = new Promise<YouTubeApi>((resolve, reject) => {
    const existing = document.querySelector<HTMLScriptElement>('script[src="https://www.youtube.com/iframe_api"]');
    const script = existing ?? document.createElement('script');
    const previousCallback = window.onYouTubeIframeAPIReady;
    window.onYouTubeIframeAPIReady = () => {
      previousCallback?.();
      if (window.YT?.Player) resolve(window.YT);
      else reject(new Error('No se pudo inicializar el reproductor de YouTube.'));
    };
    script.onerror = () => reject(new Error('No se pudo cargar el reproductor de YouTube.'));
    if (!existing) {
      script.src = 'https://www.youtube.com/iframe_api';
      document.head.appendChild(script);
    }
  }).catch((error: unknown) => {
    apiPromise = null;
    throw error;
  });
  apiPromise = loading;
  return loading;
}

export async function createYouTubePlayer(
  element: HTMLElement,
  videoId: string,
  onStatus: (status: YouTubePlayerStatus) => void,
  onError: (message: string) => void,
): Promise<YouTubePlayerHandle> {
  const api = await loadYouTubeApi();
  const playerState: { current: YouTubePlayerApi | null } = { current: null };
  let pollId = 0;
  let cancelled = false;
  const status = () => {
    if (!playerState.current) return;
    onStatus({
      currentTime: playerState.current.getCurrentTime() || 0,
      duration: playerState.current.getDuration() || 0,
      isPlaying: playerState.current.getPlayerState() === api.PlayerState.PLAYING,
    });
  };
  try {
    await new Promise<void>((resolve, reject) => {
      const initializationTimeout = window.setTimeout(() => reject(new Error('El reproductor de YouTube no respondió.')), 15000);
      playerState.current = new api.Player(element, {
        videoId,
        playerVars: { autoplay: 1, controls: 1, rel: 0, playsinline: 1, enablejsapi: 1, origin: window.location.origin },
        events: {
          onReady: () => {
            window.clearTimeout(initializationTimeout);
            if (cancelled) playerState.current?.destroy();
            else {
              playerState.current?.setVolume(70);
              status();
              resolve();
            }
          },
          onStateChange: () => status(),
          onError: (event: { data?: number }) => {
            const message = event.data === 101 || event.data === 150
              ? 'Este video no permite reproducción incrustada. Prueba otro enlace de YouTube.'
              : `YouTube no pudo reproducir el video (código ${event.data ?? 'desconocido'}).`;
            onError(message);
            window.clearTimeout(initializationTimeout);
            reject(new Error(message));
          },
        },
      });
    });
  } catch (error) {
    playerState.current?.destroy();
    playerState.current = null;
    throw error;
  }
  pollId = window.setInterval(status, 750);
  return {
    destroy() {
      cancelled = true;
      window.clearInterval(pollId);
      playerState.current?.destroy();
      playerState.current = null;
    },
    play() { playerState.current?.playVideo(); },
    pause() { playerState.current?.pauseVideo(); },
    load(nextVideoId) { playerState.current?.loadVideoById(nextVideoId); },
    seek(seconds) { playerState.current?.seekTo(seconds, true); },
    setVolume(volume) { playerState.current?.setVolume(Math.max(0, Math.min(100, volume))); },
  };
}
