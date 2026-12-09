// Entidades de dominio para lectura bíblica y subrayados
export interface BibleBook {
  readonly fileName: string;
  readonly displayName: string;
  readonly abrev: string;
  readonly chapters: number;
  readonly testament: string;
}

export interface BibleVerse {
  readonly id: number;
  readonly number: number;
  readonly text: string;
  readonly study?: string;
}

export interface BibleChapter {
  readonly bookFileName: string;
  readonly bookName: string;
  readonly chapter: number;
  readonly totalChapters: number;
  readonly verses: readonly BibleVerse[];
}

export type HighlightColor = string;

export interface VerseHighlight {
  readonly key: string;
  readonly color?: HighlightColor;
  readonly note?: string;
}
