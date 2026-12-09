import type { BibleBook } from '../../features/bible/domain/entities/Bible';

// Versiones bíblicas oficiales (Bolls Life + HelloAO) y catálogo canónico de 66 libros
export const BIBLE_VERSIONS = [
  { id: 'rv1960', bolls: 'RV1960', label: 'Reina Valera 1960', source: 'bolls', apiId: 'RV1960', testament: null },
  { id: 'ntv', bolls: 'NTV', label: 'Nueva Traducción Viviente', source: 'bolls', apiId: 'NTV', testament: null },
  { id: 'lbla', bolls: 'LBLA', label: 'La Biblia de las Américas', source: 'bolls', apiId: 'LBLA', testament: null },
  { id: 'onbv', bolls: 'ONBV', label: 'Nueva Biblia Viva (Lenguaje Sencillo)', source: 'helloao', apiId: 'spa_onbv', testament: null },
  { id: 'bes', bolls: 'BES', label: 'Biblia en Español Sencillo 2026', source: 'helloao', apiId: 'spa_bes', testament: null },
  { id: 'pdt', bolls: 'PDT', label: 'Palabra de Dios para Todos', source: 'bolls', apiId: 'PDT', testament: null },
  { id: 'btx3', bolls: 'BTX3', label: 'La Biblia Textual', source: 'bolls', apiId: 'BTX3', testament: null },
  { id: 'r09', bolls: 'R09', label: 'Reina Valera 1909', source: 'helloao', apiId: 'spa_r09', testament: null },
  { id: 'rv2004', bolls: 'RV2004', label: 'Reina Valera Gómez 2004', source: 'bolls', apiId: 'RV2004', testament: null },
  { id: 'ntbt', bolls: 'NTBT', label: 'Nueva Traducción BibliaTodo', source: 'bolls', apiId: 'NTBT', testament: null },
  { id: 'vbl', bolls: 'VBL', label: 'Versión Biblia Libre', source: 'helloao', apiId: 'spa_vbl', testament: null },
  { id: 'wlc', bolls: 'WLC', label: 'Códice de Leningrado (AT Hebreo)', source: 'bolls', apiId: 'WLC', testament: 'AT' },
  { id: 'lxx', bolls: 'LXX', label: 'Septuaginta LXX (AT Griego)', source: 'bolls', apiId: 'LXX', testament: 'AT' },
  { id: 'na28', bolls: 'NA28', label: 'Novum Testamentum Graece NA28 (NT Griego)', source: 'bolls', apiId: 'NA28', testament: 'NT' },
] as const;

const AT = 'Antiguo Testamento';
const NT = 'Nuevo Testamento';

// Catálogo estático de 66 libros para no depender de archivos locales en public/data/rv1960
export const BIBLE_BOOKS_CATALOG: BibleBook[] = [
  { fileName: 'Genesis', displayName: 'Génesis', abrev: 'GN', chapters: 50, testament: AT },
  { fileName: 'Exodo', displayName: 'Éxodo', abrev: 'EX', chapters: 40, testament: AT },
  { fileName: 'Levitico', displayName: 'Levítico', abrev: 'LV', chapters: 27, testament: AT },
  { fileName: 'Numeros', displayName: 'Números', abrev: 'NM', chapters: 36, testament: AT },
  { fileName: 'Deuteronomio', displayName: 'Deuteronomio', abrev: 'DT', chapters: 34, testament: AT },
  { fileName: 'Josue', displayName: 'Josué', abrev: 'JOS', chapters: 24, testament: AT },
  { fileName: 'Jueces', displayName: 'Jueces', abrev: 'JUE', chapters: 21, testament: AT },
  { fileName: 'Rut', displayName: 'Rut', abrev: 'RT', chapters: 4, testament: AT },
  { fileName: '1-Samuel', displayName: '1 Samuel', abrev: '1S', chapters: 31, testament: AT },
  { fileName: '2-Samuel', displayName: '2 Samuel', abrev: '2S', chapters: 24, testament: AT },
  { fileName: '1-Reyes', displayName: '1 Reyes', abrev: '1R', chapters: 22, testament: AT },
  { fileName: '2-Reyes', displayName: '2 Reyes', abrev: '2R', chapters: 25, testament: AT },
  { fileName: '1-Cronicas', displayName: '1 Crónicas', abrev: '1CR', chapters: 29, testament: AT },
  { fileName: '2-Cronicas', displayName: '2 Crónicas', abrev: '2CR', chapters: 36, testament: AT },
  { fileName: 'Esdras', displayName: 'Esdras', abrev: 'ESD', chapters: 10, testament: AT },
  { fileName: 'Nehemias', displayName: 'Nehemías', abrev: 'NEH', chapters: 13, testament: AT },
  { fileName: 'Ester', displayName: 'Ester', abrev: 'EST', chapters: 10, testament: AT },
  { fileName: 'Job', displayName: 'Job', abrev: 'JOB', chapters: 42, testament: AT },
  { fileName: 'Salmos', displayName: 'Salmos', abrev: 'SAL', chapters: 150, testament: AT },
  { fileName: 'Proverbios', displayName: 'Proverbios', abrev: 'PR', chapters: 31, testament: AT },
  { fileName: 'Eclesiastes', displayName: 'Eclesiastés', abrev: 'EC', chapters: 12, testament: AT },
  { fileName: 'Cantares', displayName: 'Cantares', abrev: 'CNT', chapters: 8, testament: AT },
  { fileName: 'Isaias', displayName: 'Isaías', abrev: 'IS', chapters: 66, testament: AT },
  { fileName: 'Jeremias', displayName: 'Jeremías', abrev: 'JER', chapters: 52, testament: AT },
  { fileName: 'Lamentaciones', displayName: 'Lamentaciones', abrev: 'LM', chapters: 5, testament: AT },
  { fileName: 'Ezequiel', displayName: 'Ezequiel', abrev: 'EZ', chapters: 48, testament: AT },
  { fileName: 'Daniel', displayName: 'Daniel', abrev: 'DN', chapters: 12, testament: AT },
  { fileName: 'Oseas', displayName: 'Oseas', abrev: 'OS', chapters: 14, testament: AT },
  { fileName: 'Joel', displayName: 'Joel', abrev: 'JL', chapters: 3, testament: AT },
  { fileName: 'Amos', displayName: 'Amós', abrev: 'AM', chapters: 9, testament: AT },
  { fileName: 'Abdias', displayName: 'Abdías', abrev: 'ABD', chapters: 1, testament: AT },
  { fileName: 'Jonas', displayName: 'Jonás', abrev: 'JON', chapters: 4, testament: AT },
  { fileName: 'Miqueas', displayName: 'Miqueas', abrev: 'MI', chapters: 7, testament: AT },
  { fileName: 'Nahum', displayName: 'Nahúm', abrev: 'NAH', chapters: 3, testament: AT },
  { fileName: 'Habacuc', displayName: 'Habacuc', abrev: 'HAB', chapters: 3, testament: AT },
  { fileName: 'Sofonias', displayName: 'Sofonías', abrev: 'SOF', chapters: 3, testament: AT },
  { fileName: 'Hageo', displayName: 'Hageo', abrev: 'HAG', chapters: 2, testament: AT },
  { fileName: 'Zacarias', displayName: 'Zacarías', abrev: 'ZAC', chapters: 14, testament: AT },
  { fileName: 'Malaquias', displayName: 'Malaquías', abrev: 'MAL', chapters: 4, testament: AT },
  { fileName: 'Mateo', displayName: 'Mateo', abrev: 'MT', chapters: 28, testament: NT },
  { fileName: 'Marcos', displayName: 'Marcos', abrev: 'MR', chapters: 16, testament: NT },
  { fileName: 'Lucas', displayName: 'Lucas', abrev: 'LC', chapters: 24, testament: NT },
  { fileName: 'Juan', displayName: 'Juan', abrev: 'JN', chapters: 21, testament: NT },
  { fileName: 'Hechos', displayName: 'Hechos', abrev: 'HCH', chapters: 28, testament: NT },
  { fileName: 'Romanos', displayName: 'Romanos', abrev: 'RO', chapters: 16, testament: NT },
  { fileName: '1-Corintios', displayName: '1 Corintios', abrev: '1CO', chapters: 16, testament: NT },
  { fileName: '2-Corintios', displayName: '2 Corintios', abrev: '2CO', chapters: 13, testament: NT },
  { fileName: 'Galatas', displayName: 'Gálatas', abrev: 'GA', chapters: 6, testament: NT },
  { fileName: 'Efesios', displayName: 'Efesios', abrev: 'EF', chapters: 6, testament: NT },
  { fileName: 'Filipenses', displayName: 'Filipenses', abrev: 'FIL', chapters: 4, testament: NT },
  { fileName: 'Colosenses', displayName: 'Colosenses', abrev: 'COL', chapters: 4, testament: NT },
  { fileName: '1-Tesalonicenses', displayName: '1 Tesalonicenses', abrev: '1TS', chapters: 5, testament: NT },
  { fileName: '2-Tesalonicenses', displayName: '2 Tesalonicenses', abrev: '2TS', chapters: 3, testament: NT },
  { fileName: '1-Timoteo', displayName: '1 Timoteo', abrev: '1TI', chapters: 6, testament: NT },
  { fileName: '2-Timoteo', displayName: '2 Timoteo', abrev: '2TI', chapters: 4, testament: NT },
  { fileName: 'Tito', displayName: 'Tito', abrev: 'TIT', chapters: 3, testament: NT },
  { fileName: 'Filemon', displayName: 'Filemón', abrev: 'FLM', chapters: 1, testament: NT },
  { fileName: 'Hebreos', displayName: 'Hebreos', abrev: 'HE', chapters: 13, testament: NT },
  { fileName: 'Santiago', displayName: 'Santiago', abrev: 'STG', chapters: 5, testament: NT },
  { fileName: '1-Pedro', displayName: '1 Pedro', abrev: '1P', chapters: 5, testament: NT },
  { fileName: '2-Pedro', displayName: '2 Pedro', abrev: '2P', chapters: 3, testament: NT },
  { fileName: '1-Juan', displayName: '1 Juan', abrev: '1JN', chapters: 5, testament: NT },
  { fileName: '2-Juan', displayName: '2 Juan', abrev: '2JN', chapters: 1, testament: NT },
  { fileName: '3-Juan', displayName: '3 Juan', abrev: '3JN', chapters: 1, testament: NT },
  { fileName: 'Judas', displayName: 'Judas', abrev: 'JUD', chapters: 1, testament: NT },
  { fileName: 'Apocalipsis', displayName: 'Apocalipsis', abrev: 'AP', chapters: 22, testament: NT },
];

export const CANONICAL_BOOKS = BIBLE_BOOKS_CATALOG.map((b) => b.fileName);

const USFM_BOOKS = [
  'GEN', 'EXO', 'LEV', 'NUM', 'DEU', 'JOS', 'JDG', 'RUT', '1SA', '2SA', '1KI', '2KI', '1CH', '2CH',
  'EZR', 'NEH', 'EST', 'JOB', 'PSA', 'PRO', 'ECC', 'SNG', 'ISA', 'JER', 'LAM', 'EZK', 'DAN', 'HOS',
  'JOL', 'AMO', 'OBA', 'JON', 'MIC', 'NAM', 'HAB', 'ZEP', 'HAG', 'ZEC', 'MAL', 'MAT', 'MRK', 'LUK',
  'JHN', 'ACT', 'ROM', '1CO', '2CO', 'GAL', 'EPH', 'PHP', 'COL', '1TH', '2TH', '1TI', '2TI', 'TIT',
  'PHM', 'HEB', 'JAS', '1PE', '2PE', '1JN', '2JN', '3JN', 'JUD', 'REV',
];

export function getBookId(fileName: string): number {
  const idx = CANONICAL_BOOKS.indexOf(fileName);
  return idx >= 0 ? idx + 1 : 1;
}

export function getUsfmBook(fileName: string): string {
  const idx = CANONICAL_BOOKS.indexOf(fileName);
  return USFM_BOOKS[idx >= 0 ? idx : 0];
}

export function getVersionBadge(versionId?: string): string {
  return BIBLE_VERSIONS.find((v) => v.id === versionId)?.bolls ?? 'RV1960';
}

export function getVersionTestamentWarning(versionId: string, bookFileName: string): string | null {
  const ver = BIBLE_VERSIONS.find((v) => v.id === versionId);
  if (!ver?.testament) return null;
  const book = BIBLE_BOOKS_CATALOG.find((b) => b.fileName === bookFileName);
  if (!book) return null;
  if (ver.testament === 'AT' && book.testament === NT) return `${ver.bolls} solamente está disponible para el Antiguo Testamento.`;
  if (ver.testament === 'NT' && book.testament === AT) return `${ver.bolls} solamente está disponible para el Nuevo Testamento.`;
  return null;
}
