import type { YouTubePlayerHandle, YouTubePlayerStatus } from '../entities/YouTubePlayer';

export interface ProjectorMediaRepository {
  createYouTubePlayer(
    element: HTMLElement,
    videoId: string,
    onStatus: (status: YouTubePlayerStatus) => void,
    onError: (message: string) => void,
  ): Promise<YouTubePlayerHandle>;
}
