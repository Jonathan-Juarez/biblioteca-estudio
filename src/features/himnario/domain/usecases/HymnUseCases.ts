import { parseYouTubeVideoId } from '../../../../core/utils/youtube';
import type { Hymn, HymnVideoSelection } from '../entities/Hymn';
import type { HymnRepository } from '../repositories/HymnRepository';

export { parseYouTubeVideoId };

export function HymnUseCases(repository: HymnRepository) {
  return {
    getHymns(): Promise<Hymn[]> { return repository.getHymns(); },
    getVideoSelection(hymnNum: number): Promise<HymnVideoSelection> { return repository.getVideoSelection(hymnNum); },
    saveVideoSelection(hymnNum: number, value: string): void {
      const videoId = parseYouTubeVideoId(value);
      if (!videoId) throw new Error('El enlace no es válido. Pega una URL de YouTube o un ID de video de 11 caracteres.');
      repository.saveVideoSelection(hymnNum, videoId);
    },
    resetVideoSelection(hymnNum: number): Promise<HymnVideoSelection> { return repository.resetVideoSelection(hymnNum); },
  };
}
