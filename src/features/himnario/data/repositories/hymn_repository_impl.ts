import type { Hymn, HymnVideoSelection } from '../../domain/entities/Hymn';
import type { HymnRepository } from '../../domain/repositories/HymnRepository';
import { HYMNS_WITH_CHORUS } from '../sources/hymns_chorus';
import { hymnLocalSource } from '../sources/hymn_local_source';

export class HymnRepositoryImpl implements HymnRepository {
  async getHymns(): Promise<Hymn[]> {
    const hymns = await hymnLocalSource.getHymns();
    return hymns.map((hymn) => ({ ...hymn, hasChorus: HYMNS_WITH_CHORUS.has(hymn.num) }));
  }
  getVideoSelection(hymnNum: number): Promise<HymnVideoSelection> { return hymnLocalSource.getVideoSelection(hymnNum); }
  saveVideoSelection(hymnNum: number, videoId: string): void { hymnLocalSource.saveVideoSelection(hymnNum, videoId); }
  resetVideoSelection(hymnNum: number): Promise<HymnVideoSelection> { return hymnLocalSource.resetVideoSelection(hymnNum); }
}
