import { httpGetJson } from '../../../../core/network/http_client';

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
const letterCache = new Map<string, DictionaryEntry[]>();

function normalizeText(text: string): string {
  return text.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
}

// Fuente local del Diccionario Bíblico en español (exportado de diccionario.db)
export const dictionaryRemoteSource = {
  async fetchByLetter(letter: string): Promise<DictionaryEntry[]> {
    const key = letter.toLowerCase();
    const cached = letterCache.get(key);
    if (cached) return cached;
    const entries = await httpGetJson<DictionaryEntry[]>(`/data/diccionario/${key}.json`);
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
