import type { Hymn, HymnVideoSelection } from '../entities/Hymn';

export interface HymnRepository {
  getHymns(): Promise<Hymn[]>;
  getVideoSelection(hymnNum: number): Promise<HymnVideoSelection>;
  saveVideoSelection(hymnNum: number, videoId: string): void;
  resetVideoSelection(hymnNum: number): Promise<HymnVideoSelection>;
}
