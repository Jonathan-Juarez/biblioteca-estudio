import type { YouTubePlayerStatus, YouTubePlayerHandle } from '../entities/YouTubePlayer';
import type { ProjectorMediaRepository } from '../repositories/ProjectorMediaRepository';

export function ProjectorMediaUseCases(repository: ProjectorMediaRepository) {
  return {
    createYouTubePlayer(element: HTMLElement, videoId: string, onStatus: (status: YouTubePlayerStatus) => void, onError: (message: string) => void): Promise<YouTubePlayerHandle> {
      return repository.createYouTubePlayer(element, videoId, onStatus, onError);
    },
  };
}
