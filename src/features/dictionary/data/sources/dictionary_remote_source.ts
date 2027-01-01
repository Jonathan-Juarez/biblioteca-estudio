import { httpGetJson } from '../../../../core/network/http_client';
import { appStorage } from '../../../../core/storage/app_storage';

export interface DictionaryRef {
  readonly reference: string;
  readonly original: string;
}

export interface DictionaryEntry {
  readonly topic: string;
  readonly definition: string;
  readonly refs: readonly DictionaryRef[];
}

const LETTERS = 'abcdefghijklmnopqrstuvwxyz'.split('');
const DICT_CACHE = 'be-dictionary-v1';
const DICT_OFFLINE_KEY = 'be_dictionary_offline';
const letterCache = new Map<string, DictionaryEntry[]>();

function normalizeText(text: string): string {
  return text.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
}

// Fuente local del Diccionario Bíblico en español con descarga offline opcional
export const dictionaryRemoteSource = {
  isDownloaded(): boolean {
    return appStorage.getJson<boolean>(DICT_OFFLINE_KEY, false);
  },
  async downloadAll(onProgress?: (pct: number) => void): Promise<void> {
    if (typeof caches === 'undefined') throw new Error('Almacenamiento offline no disponible en este navegador.');
    const cache = await caches.open(DICT_CACHE);
    for (let i = 0; i < LETTERS.length; i += 5) {
      const batch = LETTERS.slice(i, i + 5);
      await Promise.all(batch.map(async (l) => {
        const url = `/data/diccionario/${l}.json`;
        const res = await fetch(url);
        if (!res.ok) throw new Error('No se pudo descargar el diccionario completo en este momento.');
        await cache.put(url, res.clone());
      }));
      onProgress?.(Math.min(100, Math.round(((i + batch.length) / LETTERS.length) * 100)));
    }
    appStorage.setJson(DICT_OFFLINE_KEY, true);
  },
  async removeOffline(): Promise<void> {
    if (typeof caches !== 'undefined') await caches.delete(DICT_CACHE);
    appStorage.setJson(DICT_OFFLINE_KEY, false);
  },
  async fetchByLetter(letter: string): Promise<DictionaryEntry[]> {
    const key = letter.toLowerCase();
    const cached = letterCache.get(key);
    if (cached) return cached;
    const url = `/data/diccionario/${key}.json`;
    if (typeof caches !== 'undefined') {
      const cache = await caches.open(DICT_CACHE);
      const hit = await cache.match(url);
      if (hit) {
        const entries = (await hit.json()) as DictionaryEntry[];
        letterCache.set(key, entries);
        return entries;
      }
    }
    const entries = await httpGetJson<DictionaryEntry[]>(url);
    letterCache.set(key, entries);
    return entries;
  },
  async searchAll(query: string): Promise<DictionaryEntry[]> {
    const q = normalizeText(query.trim());
    if (!q) return this.fetchByLetter('a');
    const allBuckets = await Promise.all(LETTERS.map((l) => this.fetchByLetter(l)));
    const titleMatches: DictionaryEntry[] = [];
    const bodyMatches: DictionaryEntry[] = [];
    for (const bucket of allBuckets) {
      for (const entry of bucket) {
        if (normalizeText(entry.topic).includes(q)) titleMatches.push(entry);
        else if (normalizeText(entry.definition).includes(q)) bodyMatches.push(entry);
      }
    }
    return [...titleMatches, ...bodyMatches].slice(0, 50);
  },
};
