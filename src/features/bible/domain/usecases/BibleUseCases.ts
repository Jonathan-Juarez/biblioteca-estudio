import type { VerseHighlight } from '../entities/Bible';
import type { BibleRepository } from '../repositories/BibleRepository';

// Casos de uso del módulo bíblico
export const BibleUseCases = (repo: BibleRepository) => ({
  getBooks: () => repo.getBooks(),
  getChapter: (bookFileName: string, chapter: number, version?: string) => repo.getChapter(bookFileName, chapter, version),
  getHighlights: () => repo.getHighlights(),
  saveHighlight: (highlight: VerseHighlight) => repo.saveHighlight(highlight),
  removeHighlight: (key: string) => repo.removeHighlight(key),
});
