import { bibleLocalSource } from '../../features/bible/data/sources/bible_local_source';
import type { BibleVerse } from '../../features/bible/domain/entities/Bible';

export interface ReferenceSection {
  subtitle: string;
  bookFileName: string;
  chapter: number;
  verses: BibleVerse[];
}

export interface ResolvedReference {
  title: string;
  bookFileName: string;
  chapter: number;
  sections: ReferenceSection[];
}

const EN_TO_ES_BOOK: Record<string, string> = {
  gen: 'Genesis', genesis: 'Genesis', ex: 'Exodo', exod: 'Exodo', exodus: 'Exodo',
  lev: 'Levitico', leviticus: 'Levitico', num: 'Numeros', numbers: 'Numeros',
  deut: 'Deuteronomio', deuteronomy: 'Deuteronomio', josh: 'Josue', joshua: 'Josue',
  judg: 'Jueces', judges: 'Jueces', ruth: 'Rut',
  '1 sam': '1-Samuel', '1 samuel': '1-Samuel', '2 sam': '2-Samuel', '2 samuel': '2-Samuel',
  '1 kgs': '1-Reyes', '2 kgs': '2-Reyes', '1 kings': '1-Reyes', '2 kings': '2-Reyes',
  '1 chr': '1-Cronicas', '2 chr': '2-Cronicas', '1 chronicles': '1-Cronicas', '2 chronicles': '2-Cronicas',
  ezra: 'Esdras', neh: 'Nehemias', nehemiah: 'Nehemias', esth: 'Ester', esther: 'Ester',
  job: 'Job', ps: 'Salmos', psa: 'Salmos', psalm: 'Salmos', psalms: 'Salmos',
  prov: 'Proverbios', proverbs: 'Proverbios', eccl: 'Eclesiastes', ecclesiastes: 'Eclesiastes',
  song: 'Cantares', isa: 'Isaias', isaiah: 'Isaias', jer: 'Jeremias', jeremiah: 'Jeremias',
  lam: 'Lamentaciones', lamentations: 'Lamentaciones', ezek: 'Ezequiel', ezekiel: 'Ezequiel',
  dan: 'Daniel', daniel: 'Daniel', hos: 'Oseas', hosea: 'Oseas', joel: 'Joel', amos: 'Amos',
  obad: 'Abdias', obadiah: 'Abdias', jonah: 'Jonas', mic: 'Miqueas', micah: 'Miqueas',
  nah: 'Nahum', nahum: 'Nahum', hab: 'Habacuc', habakkuk: 'Habacuc', zeph: 'Sofonias', zephaniah: 'Sofonias',
  hag: 'Hageo', haggai: 'Hageo', zech: 'Zacarias', zechariah: 'Zacarias', mal: 'Malaquias', malachi: 'Malaquias',
  matt: 'Mateo', matthew: 'Mateo', mark: 'Marcos', luke: 'Lucas', john: 'Juan',
  acts: 'Hechos', rom: 'Romanos', romans: 'Romanos',
  '1 cor': '1-Corintios', '1 corinthians': '1-Corintios', '2 cor': '2-Corintios', '2 corinthians': '2-Corintios',
  gal: 'Galatas', galatians: 'Galatas', eph: 'Efesios', ephesians: 'Efesios',
  phil: 'Filipenses', philippians: 'Filipenses', col: 'Colosenses', colossians: 'Colosenses',
  '1 thess': '1-Tesalonicenses', '2 thess': '2-Tesalonicenses',
  '1 tim': '1-Timoteo', '1 timothy': '1-Timoteo', '2 tim': '2-Timoteo', '2 timothy': '2-Timoteo',
  titus: 'Tito', phlm: 'Filemon', philemon: 'Filemon', heb: 'Hebreos', hebrews: 'Hebreos',
  jas: 'Santiago', james: 'Santiago', '1 pet': '1-Pedro', '1 peter': '1-Pedro', '2 pet': '2-Pedro', '2 peter': '2-Pedro',
  '1 john': '1-Juan', '2 john': '2-Juan', '3 john': '3-Juan', jude: 'Judas', rev: 'Apocalipsis', revelation: 'Apocalipsis',
};

export interface ReferenceResolutionResult {
  reference: ResolvedReference | null;
  targetVerse?: number | null;
  isReferenceSyntax: boolean;
  error?: string;
}

function normBookKey(s: string): string {
  return s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[.-]/g, ' ').replace(/\s+/g, ' ').trim().toLowerCase();
}

function findBookMatch(books: Awaited<ReturnType<typeof bibleLocalSource.fetchBooks>>, rawInput: string) {
  const rawBook = normBookKey(rawInput);
  const mapped = normBookKey(EN_TO_ES_BOOK[rawBook] ?? rawBook);
  return books.find((b) => {
    const fileNorm = normBookKey(b.fileName);
    const dispNorm = normBookKey(b.displayName);
    const abrevNorm = normBookKey(b.abrev);
    return fileNorm === mapped || dispNorm === mapped || abrevNorm === mapped || dispNorm.startsWith(mapped) || fileNorm.startsWith(mapped);
  });
}

// Valida sintaxis de cita (acepta ":" o espacio) y normaliza el formato estándar
export async function validateAndResolveBibleReference(refText: string, version = 'rv1960'): Promise<ReferenceResolutionResult> {
  const books = await bibleLocalSource.fetchBooks();
  const trimmed = refText.trim();
  const match = trimmed.match(/^(\d?\s*[A-Za-zÁÉÍÓÚáéíóúñÑ.]+)\s+(\d+)(?:[:.\s]+(\d+)(?:-(\d+))?)?$/);
  if (!match) return { reference: null, isReferenceSyntax: false };

  const found = findBookMatch(books, match[1]);
  if (!found) return { reference: null, isReferenceSyntax: false };

  const chap = Number(match[2]);
  if (chap < 1 || chap > found.chapters) {
    return { reference: null, isReferenceSyntax: true, error: `${found.displayName} solo tiene ${found.chapters} ${found.chapters === 1 ? 'capítulo' : 'capítulos'}.` };
  }

  const chapterData = await bibleLocalSource.fetchChapter(found.fileName, chap, version);
  const hasVerse = Boolean(match[3]);
  const startV = hasVerse ? Number(match[3]) : 1;
  const endV = match[4] ? Number(match[4]) : (hasVerse ? startV : 5);
  if (startV < 1 || startV > chapterData.verses.length) {
    return { reference: null, isReferenceSyntax: true, error: `${found.displayName} ${chap} solo tiene ${chapterData.verses.length} ${chapterData.verses.length === 1 ? 'versículo' : 'versículos'}.` };
  }

  const normalizedTitle = hasVerse
    ? `${found.displayName} ${chap}:${startV}${match[4] && endV > startV ? `-${endV}` : ''}`
    : `${found.displayName} ${chap}`;
  const verses = chapterData.verses.filter((v) => v.number >= startV && v.number <= endV);
  return {
    isReferenceSyntax: true,
    targetVerse: hasVerse ? startV : null,
    reference: { title: normalizedTitle, bookFileName: found.fileName, chapter: chap, sections: [{ subtitle: `${found.displayName} ${chap}:${startV}`, bookFileName: found.fileName, chapter: chap, verses }] },
  };
}
export async function resolveBibleReference(refText: string): Promise<ResolvedReference | null> {
  const books = await bibleLocalSource.fetchBooks();
  const parts = refText.split(/\s*(?:;|\by\b|,(?=\s*\d?\s*[A-Za-zÁÉÍÓÚáéíóúñÑ]))\s*/i).filter(Boolean);
  let currentBookFile = '';
  let currentBookName = '';
  const sections: ReferenceSection[] = [];

  for (const part of parts) {
    const withBook = part.match(/^(\d?\s*[A-Za-zÁÉÍÓÚáéíóúñÑ.]+)\s+(\d+)(?:[:\s]+([\d,\s–-]+)|[-–](\d+))?/);
    const chapOnly = !withBook ? part.match(/^(\d+)(?:[:\s]+([\d,\s–-]+)|[-–](\d+))?/) : null;
    if (!withBook && !chapOnly) continue;

    if (withBook) {
      const found = findBookMatch(books, withBook[1]);
      if (!found) continue;
      currentBookFile = found.fileName;
      currentBookName = found.displayName;
    }
    if (!currentBookFile) continue;

    const chapStart = Number(withBook ? withBook[2] : chapOnly![1]);
    const verseSpec = (withBook ? withBook[3] : chapOnly![2])?.trim();
    const chapEndRaw = withBook ? withBook[4] : chapOnly![3];

    if (!verseSpec && chapEndRaw) {
      const chapEnd = Number(chapEndRaw);
      for (let c = chapStart; c <= Math.min(chapEnd, chapStart + 5); c++) {
        const chapterData = await bibleLocalSource.fetchChapter(currentBookFile, c);
        sections.push({ subtitle: `${currentBookName} ${c}`, bookFileName: currentBookFile, chapter: c, verses: [...chapterData.verses] });
      }
      continue;
    }

    const chapterData = await bibleLocalSource.fetchChapter(currentBookFile, chapStart);
    if (!verseSpec) {
      sections.push({ subtitle: `${currentBookName} ${chapStart}`, bookFileName: currentBookFile, chapter: chapStart, verses: [...chapterData.verses] });
      continue;
    }

    const wantedNums = new Set<number>();
    for (const seg of verseSpec.split(',')) {
      const range = seg.trim().match(/^(\d+)(?:[-–](\d+))?$/);
      if (!range) continue;
      const a = Number(range[1]);
      const b = range[2] ? Number(range[2]) : a;
      for (let n = a; n <= b; n++) wantedNums.add(n);
    }
    const verses = chapterData.verses.filter((v) => wantedNums.has(v.number));
    if (verses.length > 0) {
      sections.push({ subtitle: `${currentBookName} ${chapStart}:${verseSpec}`, bookFileName: currentBookFile, chapter: chapStart, verses });
    }
  }

  if (sections.length === 0) return null;
  return { title: refText, bookFileName: sections[0].bookFileName, chapter: sections[0].chapter, sections };
}
