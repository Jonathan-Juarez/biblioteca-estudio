// Cálculo determinístico del capítulo diario de Reavivados por su Palabra (#RPSP)
const RPSP_PLAN: Array<{ book: string; name: string; chapters: number }> = [
  { book: 'Genesis', name: 'Génesis', chapters: 50 }, { book: 'Exodo', name: 'Éxodo', chapters: 40 },
  { book: 'Levitico', name: 'Levítico', chapters: 27 }, { book: 'Numeros', name: 'Números', chapters: 36 },
  { book: 'Deuteronomio', name: 'Deuteronomio', chapters: 34 }, { book: 'Josue', name: 'Josué', chapters: 24 },
  { book: 'Jueces', name: 'Jueces', chapters: 21 }, { book: 'Rut', name: 'Rut', chapters: 4 },
  { book: '1-Samuel', name: '1 Samuel', chapters: 31 }, { book: '2-Samuel', name: '2 Samuel', chapters: 24 },
  { book: '1-Reyes', name: '1 Reyes', chapters: 22 }, { book: '2-Reyes', name: '2 Reyes', chapters: 25 },
  { book: '1-Cronicas', name: '1 Crónicas', chapters: 29 }, { book: '2-Cronicas', name: '2 Crónicas', chapters: 36 },
  { book: 'Esdras', name: 'Esdras', chapters: 10 }, { book: 'Nehemias', name: 'Nehemías', chapters: 13 },
  { book: 'Ester', name: 'Ester', chapters: 10 }, { book: 'Job', name: 'Job', chapters: 42 },
  { book: 'Salmos', name: 'Salmos', chapters: 150 }, { book: 'Proverbios', name: 'Proverbios', chapters: 31 },
  { book: 'Eclesiastes', name: 'Eclesiastés', chapters: 12 }, { book: 'Cantares', name: 'Cantares', chapters: 8 },
  { book: 'Isaias', name: 'Isaías', chapters: 66 }, { book: 'Jeremias', name: 'Jeremías', chapters: 52 },
  { book: 'Lamentaciones', name: 'Lamentaciones', chapters: 5 }, { book: 'Ezequiel', name: 'Ezequiel', chapters: 48 },
  { book: 'Daniel', name: 'Daniel', chapters: 12 }, { book: 'Oseas', name: 'Oseas', chapters: 14 },
  { book: 'Joel', name: 'Joel', chapters: 3 }, { book: 'Amos', name: 'Amós', chapters: 9 },
  { book: 'Abdias', name: 'Abdías', chapters: 1 }, { book: 'Jonas', name: 'Jonás', chapters: 4 },
  { book: 'Miqueas', name: 'Miqueas', chapters: 7 }, { book: 'Nahum', name: 'Nahúm', chapters: 3 },
  { book: 'Habacuc', name: 'Habacuc', chapters: 3 }, { book: 'Sofonias', name: 'Sofonías', chapters: 3 },
  { book: 'Hageo', name: 'Hageo', chapters: 2 }, { book: 'Zacarias', name: 'Zacarías', chapters: 14 },
  { book: 'Malaquias', name: 'Malaquías', chapters: 4 }, { book: 'Mateo', name: 'Mateo', chapters: 28 },
  { book: 'Marcos', name: 'Marcos', chapters: 16 }, { book: 'Lucas', name: 'Lucas', chapters: 24 },
  { book: 'Juan', name: 'Juan', chapters: 21 }, { book: 'Hechos', name: 'Hechos', chapters: 28 },
  { book: 'Romanos', name: 'Romanos', chapters: 16 }, { book: '1-Corintios', name: '1 Corintios', chapters: 16 },
  { book: '2-Corintios', name: '2 Corintios', chapters: 13 }, { book: 'Galatas', name: 'Gálatas', chapters: 6 },
  { book: 'Efesios', name: 'Efesios', chapters: 6 }, { book: 'Filipenses', name: 'Filipenses', chapters: 4 },
  { book: 'Colosenses', name: 'Colosenses', chapters: 4 }, { book: '1-Tesalonicenses', name: '1 Tesalonicenses', chapters: 5 },
  { book: '2-Tesalonicenses', name: '2 Tesalonicenses', chapters: 3 }, { book: '1-Timoteo', name: '1 Timoteo', chapters: 6 },
  { book: '2-Timoteo', name: '2 Timoteo', chapters: 4 }, { book: 'Tito', name: 'Tito', chapters: 3 },
  { book: 'Filemon', name: 'Filemón', chapters: 1 }, { book: 'Hebreos', name: 'Hebreos', chapters: 13 },
  { book: 'Santiago', name: 'Santiago', chapters: 5 }, { book: '1-Pedro', name: '1 Pedro', chapters: 5 },
  { book: '2-Pedro', name: '2 Pedro', chapters: 3 }, { book: '1-Juan', name: '1 Juan', chapters: 5 },
  { book: '2-Juan', name: '2 Juan', chapters: 1 }, { book: '3-Juan', name: '3 Juan', chapters: 1 },
  { book: 'Judas', name: 'Judas', chapters: 1 }, { book: 'Apocalipsis', name: 'Apocalipsis', chapters: 22 },
];

export function getTodayRpsp(): { book: string; name: string; chapter: number } {
  const refDate = new Date(2026, 2, 31); // 31 de marzo de 2026 = 1 Crónicas 11 (índice 348)
  const now = new Date();
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const delta = Math.round((today.getTime() - refDate.getTime()) / 86400000);
  let rem = (((348 + delta) % 1189) + 1189) % 1189;
  for (const b of RPSP_PLAN) {
    if (rem < b.chapters) return { book: b.book, name: b.name, chapter: rem + 1 };
    rem -= b.chapters;
  }
  return { book: 'Genesis', name: 'Génesis', chapter: 1 };
}
