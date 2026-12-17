import { useEffect, useState } from 'react';
import { BookOpen } from '../../../../core/theme/app_icon';
import { ContainerFormat } from '../../../../core/components/ContainerFormat';
import { NavigationPillFormat } from '../../../../core/components/NavigationPillFormat';
import { SnackBarFormat } from '../../../../core/components/SnackBarFormat';
import { VersePreviewDialog } from '../../../../core/components/VersePreviewDialog';
import { resolveBibleReference, type ResolvedReference } from '../../../../core/utils/bible_reference';
import { useSwipeNavigation } from '../../../../core/utils/use_swipe_navigation';
import { useFeJesus } from '../hooks/useFeJesus';

const SECTIONS = [
  { id: 'basico', label: 'Básico' },
  { id: 'avanzado', label: 'Avanzado' },
  { id: 'jovenes', label: 'Jóvenes' },
];

// Página del curso doctrinal La Fe de Jesús con selectores limpios
export function FeJesusPage() {
  const { data: lessons, supplements, notes, position, isLoading, error, saveNote, savePosition, clearError } = useFeJesus();
  const [section, setSection] = useState(() => position?.section ?? 'basico');
  const [lessonId, setLessonId] = useState(() => position?.lessonId ?? 1);
  const [versePreview, setVersePreview] = useState<ResolvedReference | null>(null);
  const [navModalOpen, setNavModalOpen] = useState(false);
  const [lessonFilter, setLessonFilter] = useState('');

  const sectionLessons = lessons.filter((l) => l.section === section);
  const current = sectionLessons.find((l) => l.id === lessonId) ?? sectionLessons[0] ?? null;
  const currentLessonId = current?.id;
  const currentSection = current?.section;
  const supplement = supplements.find((item) => item.id === current?.id) ?? null;
  const studyParagraphs = supplement?.study
    .replace(/(?<=[a-záéíóú])(?=[A-ZÁÉÍÓÚÑ])/gu, '\n\n')
    .replace(/([.!?])(?=[A-ZÁÉÍÓÚÜ¿«])/gu, '$1\n\n')
    .split(/\n{2,}/u)
    .map((paragraph) => paragraph.trim())
    .filter(Boolean) ?? [];
  const lessonIdx = sectionLessons.findIndex((l) => l.id === current?.id);
  const swipe = useSwipeNavigation(
    () => { if (lessonIdx > 0) setLessonId(sectionLessons[lessonIdx - 1].id); },
    () => { if (lessonIdx >= 0 && lessonIdx < sectionLessons.length - 1) setLessonId(sectionLessons[lessonIdx + 1].id); },
  );

  useEffect(() => {
    if (currentLessonId !== undefined && currentSection) savePosition({ section: currentSection, lessonId: currentLessonId });
  }, [currentLessonId, currentSection, savePosition]);

  const openRef = async (refText: string) => {
    const resolved = await resolveBibleReference(refText);
    if (resolved) setVersePreview(resolved);
  };

  const filteredLessons = lessonFilter.trim()
    ? sectionLessons.filter((l) => `${l.id} ${l.title}`.toLowerCase().includes(lessonFilter.trim().toLowerCase()))
    : sectionLessons;

  return (
    <>
      <div className="page-header"><h2>La Fe de Jesús</h2></div>

      {navModalOpen && (
        <div className="modal-backdrop" onClick={() => setNavModalOpen(false)}>
          <div className="modal-card modal-wide" onClick={(e) => e.stopPropagation()}>
            <div className="day-tabs nav-modal-tabs">
              {SECTIONS.map((s) => (
                <button key={s.id} type="button" className={`day-tab ${section === s.id ? 'active' : ''}`} onClick={() => {
                  setSection(s.id);
                  const first = lessons.find((l) => l.section === s.id);
                  if (first) setLessonId(first.id);
                }}>{s.label}</button>
              ))}
            </div>
            <input autoFocus type="search" className="form-input" placeholder="Buscar lección..." value={lessonFilter} onChange={(e) => setLessonFilter(e.target.value)} />
            <div className="modal-body col-gap">
              {filteredLessons.map((l) => (
                <button key={l.id} type="button" className={`study-row-card ${current?.id === l.id ? 'active' : ''}`} onClick={() => { setLessonId(l.id); setNavModalOpen(false); }}>
                  <span>Lección {l.id}: {l.title}</span>
                </button>
              ))}
            </div>
            <div className="row-end"><button type="button" className="btn-secondary" onClick={() => setNavModalOpen(false)}>Cerrar</button></div>
          </div>
        </div>
      )}

      <VersePreviewDialog reference={versePreview} onClose={() => setVersePreview(null)} />

      <ContainerFormat>
        <div onTouchStart={swipe.onTouchStart} onTouchEnd={swipe.onTouchEnd}>
        {current ? (
          <div key={current.id} className={`col-gap lesson-content ${swipe.animClass}`}>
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
            {supplement && (
              <>
                <hr className="divider" />
                {supplement.actions.length > 0 && (
                  <section className="col-gap">
                    <h3>¿Qué debo hacer?</h3>
                    {supplement.actions.map((item, idx) => (
                      <div key={idx} className="row-between">
                        <span>{item.text}</span>
                        <button type="button" className="chip-btn row-gap" onClick={() => openRef(item.ref)}>
                          <BookOpen size={13} /><span>{item.ref}</span>
                        </button>
                      </div>
                    ))}
                  </section>
                )}
                {supplement.actions.length > 0 && supplement.resolution && <hr className="divider" />}
                {supplement.resolution && (
                  <section className="col-gap">
                    <h3>Mi resolución</h3>
                    <p>{supplement.resolution}</p>
                  </section>
                )}
                {(supplement.actions.length > 0 || supplement.resolution) && <hr className="divider" />}
                <section className="col-gap">
                  <h3>Estudio adicional</h3>
                  {studyParagraphs.map((paragraph, idx) => (
                    /^[A-ZÁÉÍÓÚÜ¿«]/u.test(paragraph) && !/[.!?]/u.test(paragraph) && paragraph.length < 90
                      ? <h4 key={idx}>{paragraph}</h4>
                      : <p key={idx}>{paragraph}</p>
                  ))}
                </section>
              </>
            )}
          </div>
        ) : isLoading ? (
          <div className="col-gap" aria-busy="true" aria-label="Cargando lecciones">
            {[1, 2, 3].map((i) => <div key={i} className="skeleton-card"><div className="skeleton-line short" /><div className="skeleton-line" /></div>)}
          </div>
        ) : <p>No hay lecciones disponibles.</p>}
        </div>
      </ContainerFormat>
      <NavigationPillFormat
        title={current ? `Lección ${current.id}: ${current.title}` : 'La Fe de Jesús'}
        prevLabel="Lección anterior"
        nextLabel="Lección siguiente"
        prevDisabled={lessonIdx <= 0}
        nextDisabled={lessonIdx < 0 || lessonIdx >= sectionLessons.length - 1}
        onPrev={() => { if (lessonIdx > 0) setLessonId(sectionLessons[lessonIdx - 1].id); }}
        onNext={() => { if (lessonIdx >= 0 && lessonIdx < sectionLessons.length - 1) setLessonId(sectionLessons[lessonIdx + 1].id); }}
        onOpen={() => { setLessonFilter(''); setNavModalOpen(true); }}
      />
      <SnackBarFormat message={error ?? ''} type="error" onClose={clearError} />
    </>
  );
}
