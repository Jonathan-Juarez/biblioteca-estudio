import type { BibleBook, BibleChapter, VerseHighlight } from '../../domain/entities/Bible';
import type { BibleRepository } from '../../domain/repositories/BibleRepository';
import { bibleLocalSource } from '../sources/bible_local_source';

// Implementación del repositorio bíblico
export class BibleRepositoryImpl implements BibleRepository {
  getBooks(): Promise<BibleBook[]> { return bibleLocalSource.fetchBooks(); }
  getChapter(bookFileName: string, chapter: number, version = 'rv1960'): Promise<BibleChapter> { return bibleLocalSource.fetchChapter(bookFileName, chapter, version); }
  async getHighlights(): Promise<Record<string, VerseHighlight>> { return bibleLocalSource.getHighlights(); }
  async saveHighlight(highlight: VerseHighlight): Promise<Record<string, VerseHighlight>> { return bibleLocalSource.saveHighlight(highlight); }
  async removeHighlight(key: string): Promise<Record<string, VerseHighlight>> { return bibleLocalSource.removeHighlight(key); }
}
