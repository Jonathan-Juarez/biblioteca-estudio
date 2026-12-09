import type { BibleBook, BibleChapter, VerseHighlight } from '../entities/Bible';

// Contrato de acceso a libros, capítulos y subrayados
export interface BibleRepository {
  getBooks(): Promise<BibleBook[]>;
  getChapter(bookFileName: string, chapter: number, version?: string): Promise<BibleChapter>;
  getHighlights(): Promise<Record<string, VerseHighlight>>;
  saveHighlight(highlight: VerseHighlight): Promise<Record<string, VerseHighlight>>;
  removeHighlight(key: string): Promise<Record<string, VerseHighlight>>;
}
