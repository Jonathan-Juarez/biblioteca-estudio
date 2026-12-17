import { httpGetJson } from '../../../../core/network/http_client';
import { appStorage, isJsonObject, STUDY_POSITIONS_KEY } from '../../../../core/storage/app_storage';
import { BIBLE_BOOKS_CATALOG, BIBLE_VERSIONS, getBookId, getUsfmBook } from '../../../../core/utils/bible_constants';
import type { BibleBook, BibleChapter, BibleVerse, VerseHighlight } from '../../domain/entities/Bible';
import { bibleOfflineSource } from './bible_offline_source';

interface BollsVerse { pk: number; verse: number; text: string; }
interface HelloAoItem { type: string; number?: number; content?: Array<string | { text?: string }>; }
interface HelloAoResponse { chapter?: { content?: HelloAoItem[] }; }

const HIGHLIGHTS_KEY = 'be_highlights';
const RECENT_KEY = 'be_recent_chapters';
const STUDIED_KEY = 'be_studied_chapters';
const VERSE_HINT_KEY = 'be_verse_hint_seen';
const remoteChapterCache = new Map<string, BibleChapter>();

export interface RecentChapterEntry { bookFileName: string; bookName: string; chapter: number; }
export interface BiblePosition { bookFileName: string; chapter: number; }
export interface BibleSearchHit { bookFileName: string; bookName: string; chapter: number; verse: number; text: string; }

const stripHtml = (s: string) => s.replace(/<[^>]+>/g, '').replace(/\s+/g, ' ').trim();

// Limpia posibles encabezados HTML al inicio de versículos (ej. PDT en bolls.life) sin mostrar títulos
function parseBollsVerse(rawText: string): { text: string } {
  const withoutHeading = rawText.replace(/^\s*['"]?\s*(?:<p[^>]*>[\s\S]*?<\/p>|<h[1-6][^>]*>[\s\S]*?<\/h[1-6]>)+/i, '');
  return { text: stripHtml(withoutHeading) };
}

function parseHelloAoContent(items: HelloAoItem[]): BibleVerse[] {
  const verses: BibleVerse[] = [];
  for (const item of items) {
    if (item.type !== 'verse' || !item.number) continue;
    const joined = (item.content ?? []).map((c) => (typeof c === 'string' ? c : c.text ?? '')).join(' ').replace(/\s+/g, ' ').trim();
    verses.push({ id: item.number, number: item.number, text: joined });
  }
  return verses;
}

// Fuente de datos bíblica vía Bolls Life y HelloAO APIs con extracción de títulos y persistencia local
export const bibleLocalSource = {
  async fetchBooks(): Promise<BibleBook[]> {
    return BIBLE_BOOKS_CATALOG;
  },
  async fetchChapter(bookFileName: string, chapter: number, version = 'rv1960'): Promise<BibleChapter> {
    const cacheKey = `${version}_${bookFileName}_${chapter}`;
    const cached = remoteChapterCache.get(cacheKey);
    if (cached) return cached;

    const verMeta = BIBLE_VERSIONS.find((v) => v.id === version) ?? BIBLE_VERSIONS[0];
    const bookMeta = BIBLE_BOOKS_CATALOG.find((b) => b.fileName === bookFileName);
    let verses: BibleVerse[] = [];

    if (verMeta.source === 'bolls') {
      const offline = await bibleOfflineSource.getChapter(verMeta.id, getBookId(bookFileName), chapter);
      if (offline) verses = offline;
    }

    if (verses.length === 0) {
      if (verMeta.source === 'helloao') {
        const usfm = getUsfmBook(bookFileName);
        const data = await httpGetJson<HelloAoResponse>(`https://bible.helloao.org/api/${verMeta.apiId}/${usfm}/${chapter}.json`);
        verses = parseHelloAoContent(data.chapter?.content ?? []);
      } else {
        const bookId = getBookId(bookFileName);
        const rawVerses = await httpGetJson<BollsVerse[]>(`https://bolls.life/get-text/${verMeta.apiId}/${bookId}/${chapter}/`);
        verses = rawVerses.map((v) => ({ id: v.pk, number: v.verse, ...parseBollsVerse(v.text) }));
      }
    }

    const result: BibleChapter = {
      bookFileName,
      bookName: bookMeta?.displayName ?? bookFileName.replace(/-/g, ' '),
      chapter,
      totalChapters: bookMeta?.chapters ?? 1,
      verses,
    };
    remoteChapterCache.set(cacheKey, result);
    return result;
  },
  async searchText(query: string, version = 'rv1960'): Promise<BibleSearchHit[]> {
    const offline = await bibleOfflineSource.searchText(version, query);
    if (offline) return offline;
    const verMeta = BIBLE_VERSIONS.find((v) => v.id === version) ?? BIBLE_VERSIONS[0];
    const searchBolls = verMeta.source === 'bolls' ? verMeta.apiId : 'RV1960';
    const raw = await httpGetJson<Array<{ book: number; chapter: number; verse: number; text: string }> | { results?: Array<{ book: number; chapter: number; verse: number; text: string }> }>(
      `https://bolls.life/v2/find/${searchBolls}?search=${encodeURIComponent(query)}&limit=500`,
    );
    const items = Array.isArray(raw) ? raw : (raw.results ?? []);
    return items.map((r) => {
      const bookMeta = BIBLE_BOOKS_CATALOG[r.book - 1];
      return {
        bookFileName: bookMeta?.fileName ?? 'Genesis',
        bookName: bookMeta?.displayName ?? 'Génesis',
        chapter: r.chapter,
        verse: r.verse,
        text: stripHtml(r.text),
      };
    });
  },
  getHighlights(): Record<string, VerseHighlight> { return appStorage.getJson<Record<string, VerseHighlight>>(HIGHLIGHTS_KEY, {}); },
  saveHighlight(highlight: VerseHighlight): Record<string, VerseHighlight> {
    const all = { ...this.getHighlights(), [highlight.key]: highlight };
    appStorage.setJson(HIGHLIGHTS_KEY, all);
    return all;
  },
  removeHighlight(key: string): Record<string, VerseHighlight> {
    const all = { ...this.getHighlights() };
    delete all[key];
    appStorage.setJson(HIGHLIGHTS_KEY, all);
    return all;
  },
  getStudiedChapters(): string[] { return appStorage.getJson<string[]>(STUDIED_KEY, []); },
  toggleStudiedChapter(key: string): string[] {
    const current = this.getStudiedChapters();
    const next = current.includes(key) ? current.filter((item) => item !== key) : [...current, key];
    appStorage.setJson(STUDIED_KEY, next);
    return next;
  },
  getRecents(): RecentChapterEntry[] { return appStorage.getJson<RecentChapterEntry[]>(RECENT_KEY, []); },
  getPosition(): BiblePosition | null {
    const position = appStorage.getJson<Record<string, unknown>>(STUDY_POSITIONS_KEY, {}).bible;
    if (!isJsonObject(position) || typeof position.bookFileName !== 'string' || typeof position.chapter !== 'number' || !Number.isInteger(position.chapter)) return null;
    const book = BIBLE_BOOKS_CATALOG.find((item) => item.fileName === position.bookFileName);
    return book && position.chapter > 0 && position.chapter <= book.chapters
      ? { bookFileName: position.bookFileName, chapter: position.chapter }
      : null;
  },
  savePosition(position: BiblePosition): void {
    const positions = appStorage.getJson<Record<string, unknown>>(STUDY_POSITIONS_KEY, {});
    appStorage.setJson(STUDY_POSITIONS_KEY, { ...positions, bible: position });
  },
  isVerseHintSeen(): boolean { return appStorage.getJson<boolean>(VERSE_HINT_KEY, false); },
  dismissVerseHint(): void { appStorage.setJson(VERSE_HINT_KEY, true); },
  addRecent(entry: RecentChapterEntry): RecentChapterEntry[] {
    const filtered = this.getRecents().filter((r) => !(r.bookFileName === entry.bookFileName && r.chapter === entry.chapter));
    const next = [entry, ...filtered].slice(0, 6);
    appStorage.setJson(RECENT_KEY, next);
    return next;
  },
};
