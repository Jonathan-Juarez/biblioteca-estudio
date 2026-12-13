import { useState } from 'react';
import { BookOpen } from 'lucide-react';
import { ContainerFormat } from '../../../../core/components/ContainerFormat';
import { SnackBarFormat } from '../../../../core/components/SnackBarFormat';
import { VersePreviewDialog } from '../../../../core/components/VersePreviewDialog';
import { resolveBibleReference, type ResolvedReference } from '../../../../core/utils/bible_reference';
import { useSwipeNavigation } from '../../../../core/utils/use_swipe_navigation';
import { useFeJesus } from '../hooks/useFeJesus';

const SECTIONS = [
  { id: 'basico', label: 'Curso Básico (1–20)' },
  { id: 'avanzado', label: 'Curso Avanzado (21–30)' },
  { id: 'jovenes', label: 'Suplemento Jóvenes (31–36)' },
];

// Página del curso doctrinal La Fe de Jesús con selectores limpios
export function FeJesusPage() {
  const { data: lessons, notes, isLoading, error, saveNote, clearError } = useFeJesus();
  const [section, setSection] = useState('basico');
  const [lessonId, setLessonId] = useState(1);
  const [versePreview, setVersePreview] = useState<ResolvedReference | null>(null);

  const sectionLessons = lessons.filter((l) => l.section === section);
  const current = lessons.find((l) => l.id === lessonId) ?? sectionLessons[0] ?? null;
  const lessonIdx = sectionLessons.findIndex((l) => l.id === current?.id);
  const swipe = useSwipeNavigation(
    () => { if (lessonIdx > 0) setLessonId(sectionLessons[lessonIdx - 1].id); },
    () => { if (lessonIdx >= 0 && lessonIdx < sectionLessons.length - 1) setLessonId(sectionLessons[lessonIdx + 1].id); },
  );

  const openRef = async (refText: string) => {
    const resolved = await resolveBibleReference(refText);
    if (resolved) setVersePreview(resolved);
  };

  return (
    <>
      <div className="page-header"><h2>La Fe de Jesús</h2></div>
      <div className="bible-toolbar">
        <select aria-label="Curso" className="form-select" value={section} onChange={(e) => {
          setSection(e.target.value);
          const first = lessons.find((l) => l.section === e.target.value);
          if (first) setLessonId(first.id);
        }}>
          {SECTIONS.map((s) => <option key={s.id} value={s.id}>{s.label}</option>)}
        </select>
        <select aria-label="Lección" className="form-select" value={current?.id ?? 1} onChange={(e) => setLessonId(Number(e.target.value))}>
          {sectionLessons.map((l) => <option key={l.id} value={l.id}>Lección {l.id}: {l.title}</option>)}
        </select>
      </div>

      <VersePreviewDialog reference={versePreview} onClose={() => setVersePreview(null)} />

      <ContainerFormat>
        <div onTouchStart={swipe.onTouchStart} onTouchEnd={swipe.onTouchEnd}>
        {current ? (
          <div key={current.id} className={`col-gap lesson-content ${swipe.animClass}`}>
            <h3>{current.id}. {current.title}</h3>
            {current.intro && <p>{current.intro}</p>}
            <hr className="divider" />
            {current.questions.map((item, idx) => {
              const qKey = `fj_${current.id}_q${item.id ?? idx}`;
              return (
                <div key={qKey} className="question-card">
                  <div className="row-between">
                    <span><strong>{idx + 1}. {item.q}</strong></span>
                    {item.ref && (
                      <button type="button" className="chip-btn row-gap" onClick={() => openRef(item.ref)}>
                        <BookOpen size={13} /><span>{item.ref}</span>
                      </button>
                    )}
                  </div>
                  <textarea className="lesson-note-box" placeholder="Escribe tu respuesta o notas personales aquí..." value={notes[qKey] ?? ''} onChange={(e) => saveNote(qKey, e.target.value)} />
                </div>
              );
            })}
          </div>
        ) : isLoading ? (
          <div className="col-gap" aria-busy="true" aria-label="Cargando lecciones">
            {[1, 2, 3].map((i) => <div key={i} className="skeleton-card"><div className="skeleton-line short" /><div className="skeleton-line" /></div>)}
          </div>
        ) : <p>No hay lecciones disponibles.</p>}
        </div>
      </ContainerFormat>
      <SnackBarFormat message={error ?? ''} type="error" onClose={clearError} />
    </>
  );
}
