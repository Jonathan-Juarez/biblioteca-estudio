// Entidades y preferencias de ideales JA por división (DIA / DSA)
export type JaDivision = 'dia' | 'dsa';
export type JaCategoryId = 'aventureros' | 'conquistadores' | 'mexico' | 'ja' | 'biblia';

export interface JaIdealItem {
  readonly label: string;
  readonly common?: string;
  readonly dia?: string;
  readonly dsa?: string;
}

export interface JaIdealGroup {
  readonly id: JaCategoryId;
  readonly chipLabel: string;
  readonly title: string;
  readonly cover: string;
  readonly bgColor: string;
  readonly defaultVideoId: string;
  readonly defaultYoutubeQuery: string;
  readonly items: readonly JaIdealItem[];
}

export interface JaVideoPref {
  readonly enabled: boolean;
  readonly videoId: string;
}

export const DEFAULT_JA_ORDER: readonly JaCategoryId[] = ['mexico', 'aventureros', 'conquistadores', 'ja', 'biblia'];

export interface JaIdealsPrefs {
  readonly division: JaDivision;
  readonly order: readonly JaCategoryId[];
  readonly selectedIds: readonly JaCategoryId[];
  readonly videos: Partial<Record<JaCategoryId, JaVideoPref>>;
}

export const resolveIdealText = (item: JaIdealItem, division: JaDivision): string | null =>
  item[division] ?? item.common ?? null;
