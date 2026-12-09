export interface Hymn {
  num: number;
  title: string;
  stanzas: string[];
  hasChorus?: boolean;
}

export interface HymnVideoSelection {
  videoId: string | null;
  isCustom: boolean;
}
