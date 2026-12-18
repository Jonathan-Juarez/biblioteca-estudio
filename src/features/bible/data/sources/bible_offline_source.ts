import { BIBLE_BOOKS_CATALOG, BIBLE_VERSIONS } from '../../../../core/utils/bible_constants';
import type { BibleVerse } from '../../domain/entities/Bible';
import type { BibleSearchHit } from './bible_local_source';

interface RawTranslationVerse { pk: number; book: number; chapter: number; verse: number; text: string; }

const BIBLES_CACHE = 'be-bibles-v1';
const memoryTranslations = new Map<string, RawTranslationVerse[]>();
const stripHtml = (s: string) => s.replace(/<[^>]+>/g, '').replace(/\s+/g, ' ').trim();
const cleanVerse = (raw: string) => stripHtml(raw.replace(/^\s*['"]?\s*(?:<p[^>]*>[\s\S]*?<\/p>|<h[1-6][^>]*>[\s\S]*?<\/h[1-6]>)+/i, ''));
const translationUrl = (apiId: string) => `https://bolls.life/static/translations/${encodeURIComponent(apiId)}.json`;

function getBollsMeta(versionId: string) {
  const meta = BIBLE_VERSIONS.find((v) => v.id === versionId);
  return meta?.source === 'bolls' ? meta : null;
}

async function loadTranslation(versionId: string): Promise<RawTranslationVerse[] | null> {
  const cached = memoryTranslations.get(versionId);
  if (cached) return cached;
  const meta = getBollsMeta(versionId);
  if (!meta || typeof caches === 'undefined') return null;
  const cache = await caches.open(BIBLES_CACHE);
  const res = await cache.match(translationUrl(meta.apiId));
  if (!res) return null;
  const data = (await res.json()) as RawTranslationVerse[];
  memoryTranslations.set(versionId, data);
  return data;
}

// Almacenamiento offline de versiones bíblicas completas en Cache Storage (1 petición por versión)
export const bibleOfflineSource = {
  isDownloadable(versionId: string): boolean { return Boolean(getBollsMeta(versionId)); },

  async listDownloaded(): Promise<string[]> {
    if (typeof caches === 'undefined') return [];
    const cache = await caches.open(BIBLES_CACHE);
    const keys = await cache.keys();
    const urls = new Set(keys.map((req) => req.url));
    return BIBLE_VERSIONS.filter((v) => v.source === 'bolls' && urls.has(translationUrl(v.apiId))).map((v) => v.id);
  },

  async downloadVersion(versionId: string, onProgress?: (pct: number) => void): Promise<void> {
    const meta = getBollsMeta(versionId);
    if (!meta) throw new Error('Esta versión no admite descarga completa.');
    if (typeof caches === 'undefined') throw new Error('Almacenamiento offline no disponible en este navegador.');

    let response: Response;
    try { response = await fetch(translationUrl(meta.apiId)); }
    catch (err) { throw new Error('Sin conexión a internet para descargar la versión.', { cause: err }); }
    if (!response.ok) {
      throw new Error(response.status === 429
        ? 'El servicio recibió demasiadas descargas seguidas. Intenta de nuevo en unos segundos.'
        : 'No se pudo descargar esta versión en este momento.');
    }

    const total = Number(response.headers.get('Content-Length') ?? 0);
    // Estimación cuando el servidor omite Content-Length por compresión
    const fallbackTotal = 4_500_000;
    let bytes: Uint8Array<ArrayBuffer>;
    if (response.body) {
      const reader = response.body.getReader();
      const chunks: Uint8Array[] = [];
      let received = 0;
      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        if (value) {
          chunks.push(value);
          received += value.byteLength;
          const pct = total > 0
            ? Math.min(99, Math.round((received / total) * 100))
            : Math.min(95, Math.round((received / fallbackTotal) * 100));
          onProgress?.(pct);
        }
      }
      bytes = new Uint8Array(received);
      let offset = 0;
      for (const chunk of chunks) { bytes.set(chunk, offset); offset += chunk.byteLength; }
    } else {
      bytes = new Uint8Array(await response.arrayBuffer());
    }

    const text = new TextDecoder().decode(bytes);
    const parsed = JSON.parse(text) as RawTranslationVerse[];
    if (!Array.isArray(parsed) || parsed.length === 0) throw new Error('Archivo de versión inválido.');

    const cache = await caches.open(BIBLES_CACHE);
    await cache.put(translationUrl(meta.apiId), new Response(bytes, { headers: { 'Content-Type': 'application/json' } }));
    memoryTranslations.set(versionId, parsed);
    onProgress?.(100);
  },

  async removeVersion(versionId: string): Promise<void> {
    const meta = getBollsMeta(versionId);
    memoryTranslations.delete(versionId);
    if (!meta || typeof caches === 'undefined') return;
    const cache = await caches.open(BIBLES_CACHE);
    await cache.delete(translationUrl(meta.apiId));
  },

  async getChapter(versionId: string, bookId: number, chapter: number): Promise<BibleVerse[] | null> {
    const all = await loadTranslation(versionId);
    if (!all) return null;
    return all
      .filter((v) => v.book === bookId && v.chapter === chapter)
      .map((v) => ({ id: v.pk, number: v.verse, text: cleanVerse(v.text) }));
  },

  async searchText(versionId: string, query: string): Promise<BibleSearchHit[] | null> {
    const all = await loadTranslation(versionId);
    if (!all) return null;
    const q = query.trim().toLowerCase();
    if (!q) return [];
    const hits: BibleSearchHit[] = [];
    for (const v of all) {
      const text = cleanVerse(v.text);
      if (!text.toLowerCase().includes(q)) continue;
      const bookMeta = BIBLE_BOOKS_CATALOG[v.book - 1];
      hits.push({
        bookFileName: bookMeta?.fileName ?? 'Genesis',
        bookName: bookMeta?.displayName ?? 'Génesis',
        chapter: v.chapter,
        verse: v.verse,
        text,
      });
      if (hits.length >= 120) break;
    }
    return hits;
  },
};
