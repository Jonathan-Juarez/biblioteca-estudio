import { useEffect, useState } from 'react';
import { ContainerFormat } from '../../../../core/components/ContainerFormat';
import { SnackBarFormat } from '../../../../core/components/SnackBarFormat';
import { VersePreviewDialog } from '../../../../core/components/VersePreviewDialog';
import { resolveBibleReference, type ResolvedReference } from '../../../../core/utils/bible_reference';
import { useDictionary } from '../hooks/useDictionary';

const LETTERS = 'abcdefghijklmnopqrstuvwxyz'.split('');

// Página de consulta del Diccionario Bíblico con búsqueda global (Todos) y citas clicables
export function DictionaryPage() {
  const { data, letter, isLoading, error, loadLetter, searchGlobal } = useDictionary();
  const [query, setQuery] = useState('');
  const [versePreview, setVersePreview] = useState<ResolvedReference | null>(null);

  useEffect(() => {
    if (!query.trim()) return;
    const timer = setTimeout(() => { searchGlobal(query); }, 250);
    return () => clearTimeout(timer);
  }, [query, searchGlobal]);

  const handleOpenRef = async (refText: string) => {
    const resolved = await resolveBibleReference(refText);
    if (resolved) setVersePreview(resolved);
  };

  return (
    <>
      <div className="page-header"><h2>Diccionario Bíblico</h2></div>
      <div className="bible-toolbar">
        <input type="search" className="form-input" placeholder="Buscar en todo el diccionario..." value={query} onChange={(e) => setQuery(e.target.value)} />
      </div>
      <div className="day-tabs">
        {LETTERS.map((l) => (
          <button key={l} type="button" className={`day-tab ${letter === l && !query ? 'active' : ''}`} onClick={() => { setQuery(''); loadLetter(l); }}>
            {l.toUpperCase()}
          </button>
        ))}
      </div>

      <VersePreviewDialog reference={versePreview} onClose={() => setVersePreview(null)} />

      <ContainerFormat>
        {isLoading && (
          <div className="col-gap" aria-busy="true" aria-label="Cargando términos">
            {[1, 2, 3, 4].map((i) => <div key={i} className="skeleton-card"><div className="skeleton-line short" /><div className="skeleton-line" /><div className="skeleton-line medium" /></div>)}
          </div>
        )}
        {!isLoading && (
          <div className="col-gap">
            {data.slice(0, 50).map((entry) => (
              <div key={entry.topic} className="question-card">
                <h4>{entry.topic}</h4>
                <p className="lesson-content">{entry.definition}</p>
                {entry.refs.length > 0 && (
                  <div className="recent-chips">
                    {entry.refs.slice(0, 8).map((r) => (
                      <button key={r.reference} type="button" className="chip-btn" onClick={() => handleOpenRef(r.reference)}>
                        {r.original || r.reference}
                      </button>
                    ))}
                  </div>
                )}
              </div>
            ))}
          </div>
        )}
      </ContainerFormat>
      <SnackBarFormat message={error ?? ''} type="error" />
    </>
  );
}
