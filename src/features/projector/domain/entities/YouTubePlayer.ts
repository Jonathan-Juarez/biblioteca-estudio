export interface YouTubePlayerStatus {
  currentTime: number;
  duration: number;
  isPlaying: boolean;
}

export interface YouTubePlayerHandle {
  destroy(): void;
  play(): void;
  pause(): void;
  load(videoId: string): void;
  seek(seconds: number): void;
  setVolume(volume: number): void;
}
