import { useEffect, useRef, useState } from 'react';
import { projectorChannel, type ProjectorVideoCommand, type ProjectorVideoStatus } from '../../../../core/realtime/projector_channel';
import type { YouTubePlayerHandle } from '../../domain/entities/YouTubePlayer';
import { ProjectorMediaUseCases } from '../../domain/usecases/ProjectorMediaUseCases';
import { ProjectorMediaRepositoryImpl } from '../../data/repositories/projector_media_repository_impl';

const INITIAL_STATUS: ProjectorVideoStatus = { currentTime: 0, duration: 0, isPlaying: false };
const useCases = ProjectorMediaUseCases(new ProjectorMediaRepositoryImpl());

export function useYouTubeProjector(element: HTMLElement | null, videoId?: string) {
  const playerRef = useRef<YouTubePlayerHandle | null>(null);
  const [playerState, setPlayerState] = useState<{
    videoId?: string;
    status: ProjectorVideoStatus;
    error: string | null;
  }>({ status: INITIAL_STATUS, error: null });
  const status = playerState.videoId === videoId ? playerState.status : INITIAL_STATUS;
  const error = playerState.videoId === videoId ? playerState.error : null;

  useEffect(() => {
    if (!element || !videoId) {
      return;
    }

    let cancelled = false;
    const pendingCommands: ProjectorVideoCommand[] = [];
    const unsubscribe = projectorChannel.subscribeVideoCommands((command) => {
      const player = playerRef.current;
      if (!player) { pendingCommands.push(command); return; }
      if (command.action === 'play') player.play();
      else if (command.action === 'pause') player.pause();
      else if (command.action === 'seek' && command.value !== undefined) player.seek(command.value);
      else if (command.action === 'volume' && command.value !== undefined) player.setVolume(command.value);
    });
    void useCases.createYouTubePlayer(element, videoId, (next) => {
      if (cancelled) return;
      setPlayerState({ videoId, status: next, error: null });
      projectorChannel.sendVideoStatus(next);
    }, (message) => {
      if (cancelled) return;
      setPlayerState({ videoId, status: INITIAL_STATUS, error: message });
      projectorChannel.sendVideoStatus({ ...INITIAL_STATUS, error: message });
    }).then((player) => {
      if (cancelled) { player.destroy(); return; }
      playerRef.current = player;
      pendingCommands.forEach((command) => {
        if (command.action === 'play') player.play();
        else if (command.action === 'pause') player.pause();
        else if (command.action === 'seek' && command.value !== undefined) player.seek(command.value);
        else if (command.action === 'volume' && command.value !== undefined) player.setVolume(command.value);
      });
    }).catch((err: unknown) => {
      if (cancelled) return;
      const message = err instanceof Error ? err.message : 'Error al cargar el video de YouTube.';
      setPlayerState({ videoId, status: INITIAL_STATUS, error: message });
      projectorChannel.sendVideoStatus({ ...INITIAL_STATUS, error: message });
    });
    return () => {
      cancelled = true;
      unsubscribe();
      playerRef.current?.destroy();
      playerRef.current = null;
    };
  }, [element, videoId]);

  return { status, error };
}
