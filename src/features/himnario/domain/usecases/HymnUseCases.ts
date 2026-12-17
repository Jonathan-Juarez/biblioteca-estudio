import type { Hymn, HymnVideoSelection } from '../entities/Hymn';
import type { HymnRepository } from '../repositories/HymnRepository';

export function parseYouTubeVideoId(value: string): string | null {
  const input = value.trim();
  if (/^[\w-]{11}$/.test(input)) return input;
  try {
    const url = new URL(input);
    if (url.protocol !== 'https:' && url.protocol !== 'http:') return null;
    if (!['youtube.com', 'www.youtube.com', 'm.youtube.com', 'youtu.be', 'www.youtube-nocookie.com', 'youtube-nocookie.com'].includes(url.hostname)) return null;
    const id = url.hostname.endsWith('youtu.be')
      ? url.pathname.split('/').filter(Boolean)[0]
      : url.searchParams.get('v') ?? url.pathname.match(/^\/(?:embed|shorts|live)\/([^/?]+)/)?.[1];
    return id && /^[\w-]{11}$/.test(id) ? id : null;
  } catch {
    return null;
  }
}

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
