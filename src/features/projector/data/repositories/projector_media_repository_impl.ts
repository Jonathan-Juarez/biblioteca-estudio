import type { ProjectorMediaRepository } from '../../domain/repositories/ProjectorMediaRepository';
import { createYouTubePlayer } from '../sources/youtube_player_source';

export class ProjectorMediaRepositoryImpl implements ProjectorMediaRepository {
  createYouTubePlayer = createYouTubePlayer;
}
