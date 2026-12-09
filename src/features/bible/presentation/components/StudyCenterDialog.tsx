import { useState } from 'react';
import { BookmarkCheck, BookOpen, CircleDot, FileText, Trash2 } from 'lucide-react';
import { resolveHighlightHex } from '../../../../core/utils/highlight_colors';
import type { BibleBook, VerseHighlight } from '../../domain/entities/Bible';

interface StudyCenterDialogProps {
  open: boolean;
  books: BibleBook[];
  highlights: Record<string, VerseHighlight>;
  studiedChapters: string[];
  onClose: () => void;
  onJumpTo: (bookFileName: string, chapter: number, verse: number) => void;
  onDeleteEntry: (key: string, onlyNote: boolean) => void;
}

// Diálogo Centro de Estudio con diseño de 2 columnas (Notas, Marcadores y Progreso)
export function StudyCenterDialog({ open, books, highlights, studiedChapters, onClose, onJumpTo, onDeleteEntry }: StudyCenterDialogProps) {
  const [tab, setTab] = useState<'notas' | 'marcadores' | 'progreso'>('notas');
  const [query, setQuery] = useState('');

  if (!open) return null;

  const q = query.toLowerCase();
  const allEntries = Object.values(highlights).filter((h) => h.key.toLowerCase().includes(q) || (h.note?.toLowerCase().includes(q) ?? false));
  const notesList = allEntries.filter((h) => Boolean(h.note?.trim()));
  const markersList = allEntries.filter((h) => Boolean(resolveHighlightHex(h.color)));

  const parseKey = (key: string) => {
    const [book, chap, verse] = key.split('_');
    return { book, chap: Number(chap), verse: Number(verse) };
  };

  const progressByBook = Object.entries(
    studiedChapters.reduce<Record<string, number>>((acc, item) => {
      const book = item.split('_')[0];
      acc[book] = (acc[book] ?? 0) + 1;
      return acc;
    }, {}),
  ).filter(([b]) => b.toLowerCase().includes(q));

  const subtitle = tab === 'notas'
    ? 'Administra tus notas personales creadas en los versículos.'
    : tab === 'marcadores'
      ? 'Visualiza y elimina tus marcadores y resaltados de colores.'
      : 'Monitorea tu progreso de lectura y estudio de los libros de la Biblia.';

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="modal-card modal-wide" onClick={(e) => e.stopPropagation()}>
        <div className="modal-header"><BookOpen size={18} /><h3>Centro de Estudio</h3></div>
        <div className="study-center-layout">
          <div className="study-center-nav">
            <button type="button" className={`study-tab-btn ${tab === 'notas' ? 'active' : ''}`} onClick={() => setTab('notas')}>
              <FileText size={18} /><span>Notas</span>
            </button>
            <button type="button" className={`study-tab-btn ${tab === 'marcadores' ? 'active' : ''}`} onClick={() => setTab('marcadores')}>
              <BookmarkCheck size={18} /><span>Marcadores</span>
            </button>
            <button type="button" className={`study-tab-btn ${tab === 'progreso' ? 'active' : ''}`} onClick={() => setTab('progreso')}>
              <CircleDot size={18} /><span>Progreso</span>
            </button>
          </div>

          <div className="study-center-body">
            <p>{subtitle}</p>
            <input type="search" className="form-input" placeholder="Buscar en tus notas y marcadores..." value={query} onChange={(e) => setQuery(e.target.value)} />
            <hr className="divider" />
            <div className="modal-body col-gap">
              {tab === 'progreso' && (
                progressByBook.length === 0 ? <p>No hay capítulos marcados como estudiados.</p> : progressByBook.map(([bookFile, count]) => {
                  const meta = books.find((b) => b.fileName === bookFile);
                  const total = meta?.chapters ?? 1;
                  const pct = Math.min(100, Math.round((count / total) * 100));
                  return (
                    <div key={bookFile} className="question-card">
                      <div className="row-between">
                        <h4>{meta?.displayName ?? bookFile.replace(/-/g, ' ')}</h4>
                        <span className="status-badge">{count} / {total} caps. ({pct}%)</span>
                      </div>
                      <progress className="study-progress" value={pct} max={100} />
                    </div>
                  );
                })
              )}

              {tab === 'notas' && (
                notesList.length === 0 ? <p>No hay notas guardadas.</p> : notesList.map((item) => {
                  const { book, chap, verse } = parseKey(item.key);
                  return (
                    <div key={item.key} className="study-row-card">
                      <button type="button" className="study-item-btn" onClick={() => { onJumpTo(book, chap, verse); onClose(); }}>
                        <FileText size={16} />
                        <div><h4>{book.replace(/-/g, ' ')} {chap}:{verse}</h4><p>{item.note}</p></div>
                      </button>
                      <button type="button" aria-label="Eliminar nota" className="btn-danger-icon" onClick={() => onDeleteEntry(item.key, true)}><Trash2 size={15} /></button>
                    </div>
                  );
                })
              )}

              {tab === 'marcadores' && (
                markersList.length === 0 ? <p>No hay marcadores guardados.</p> : markersList.map((item) => {
                  const { book, chap, verse } = parseKey(item.key);
                  const hex = resolveHighlightHex(item.color) ?? '#58a6ff';
                  return (
                    <div key={item.key} className="study-row-card">
                      <button type="button" className="study-item-btn" onClick={() => { onJumpTo(book, chap, verse); onClose(); }}>
                        <span className="marker-dot" style={{ backgroundColor: hex }} />
                        <div><h4>{book.replace(/-/g, ' ')} {chap}:{verse}</h4><p>Versículo resaltado</p></div>
                      </button>
                      <button type="button" aria-label="Eliminar marcador" className="btn-danger-icon" onClick={() => onDeleteEntry(item.key, false)}><Trash2 size={15} /></button>
                    </div>
                  );
                })
              )}
            </div>
          </div>
        </div>
        <div className="row-end"><button type="button" className="btn-secondary" onClick={onClose}>Cerrar</button></div>
      </div>
    </div>
  );
}
