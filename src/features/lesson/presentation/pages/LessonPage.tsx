import { useState, type MouseEvent } from 'react';
import { ContainerFormat } from '../../../../core/components/ContainerFormat';
import { SnackBarFormat } from '../../../../core/components/SnackBarFormat';
import { VersePreviewDialog } from '../../../../core/components/VersePreviewDialog';
import { resolveBibleReference, type ResolvedReference } from '../../../../core/utils/bible_reference';
import { useLesson } from '../hooks/useLesson';

const SHORT_DAYS = ['Sab', 'Dom', 'Lun', 'Mar', 'Mie', 'Jue', 'Vie'];

// Separa el contenido principal y los comentarios de Elena G. de White (igual que split_egw en Python)
function splitEgwHtml(html: string): { mainHtml: string; egwHtml: string } {
  const marker = /(<h[1-6][^>]*>[\s\S]*?(?:Elena\s+G\.?\s*(?:de\s+)?White|Elena\s+G\.?\s*W\.?)[\s\S]*?<\/h[1-6]>|<p[^>]*>\s*(?:<strong>)?Comentarios?\s+(?:de\s+)?Elena\s+G\.?\s*(?:W\.?|de\s+White)[\s\S]*?<\/p>|<hr\s*\/?>)/i;
  const match = html.match(marker);
  if (!match || match.index === undefined) return { mainHtml: html, egwHtml: '' };
  const rawEgw = html.slice(match.index + match[0].length).trim();
  const cleanEgw = rawEgw.replace(/^(?:<h[1-6][^>]*>|<p[^>]*>)\s*(?:<strong[^>]*>)?\s*(?:Comentarios?|Notas?)\s+(?:de\s+)?Elena\s+G\.?\s*(?:W\.?|de\s+White)[\s\S]*?(?:<\/strong>)?\s*(?:<\/h[1-6]>|<\/p>)/i, '').trim();
  return { mainHtml: html.slice(0, match.index).trim(), egwHtml: cleanEgw };
}

// Divide el HTML de Adventech en bloques de texto y preguntas (<code>...</code>)
function splitLessonBlocks(html: string): Array<{ type: 'html' | 'question'; content: string }> {
  const parts = html.split(/(<code[^>]*>[\s\S]*?<\/code>)/gi);
  return parts.filter((p) => p.trim()).map((p) => ({
    type: /^<code/i.test(p.trim()) ? 'question' : 'html',
    content: p.replace(/^<code[^>]*>|<\/code>$/gi, ''),
  }));
}

// Página de lectura de Escuela Sabática con preguntas inline, EGW separado y diálogo de citas
export function LessonPage() {
  const { data, isLoading, error, notes, saveNote, selectQuarterly, selectLesson, selectDay } = useLesson();
  const [versePreview, setVersePreview] = useState<ResolvedReference | null>(null);
  const baseKey = `${data.selectedQuarterly}_${data.selectedLesson}_${data.selectedDay}`;

  const handleLessonClick = async (e: MouseEvent<HTMLDivElement>) => {
    const link = (e.target as HTMLElement).closest('a');
    if (!link) return;
    e.preventDefault();
    const resolved = await resolveBibleReference(link.textContent?.trim() ?? '');
    if (resolved) setVersePreview(resolved);
  };

  const { mainHtml, egwHtml } = data.dayContent ? splitEgwHtml(data.dayContent.content) : { mainHtml: '', egwHtml: '' };
  const blocks = mainHtml ? splitLessonBlocks(mainHtml) : [];

  return (
    <>
      <div className="page-header"><h2>Escuela Sabática</h2></div>

      <div className="lesson-selectors">
        <select aria-label="Trimestre" className="form-select" value={data.selectedQuarterly} disabled={isLoading} onChange={(e) => selectQuarterly(e.target.value)}>
          {data.quarterlies.map((q) => <option key={q.id} value={q.id}>{q.title} ({q.humanDate})</option>)}
        </select>
        <select aria-label="Lección" className="form-select" value={data.selectedLesson} disabled={isLoading} onChange={(e) => selectLesson(data.selectedQuarterly, e.target.value)}>
          {data.lessons.map((l, idx) => <option key={l.id} value={l.id}>{idx + 1}. {l.title}</option>)}
        </select>
      </div>

      {data.days.length > 0 && (
        <div className="day-tabs" role="tablist">
          {data.days.map((d, idx) => (
            <button key={d.id} type="button" role="tab" aria-selected={data.selectedDay === d.id} className={`day-tab ${data.selectedDay === d.id ? 'active' : ''}`} onClick={() => selectDay(d.id)}>
              {SHORT_DAYS[idx] ?? d.title}
            </button>
          ))}
        </div>
      )}

      <VersePreviewDialog reference={versePreview} onClose={() => setVersePreview(null)} />

      <ContainerFormat>
        {isLoading && !data.dayContent && (
          <div className="col-gap" aria-busy="true" aria-label="Cargando lección">
            {[1, 2, 3].map((i) => <div key={i} className="skeleton-card"><div className="skeleton-line short" /><div className="skeleton-line" /><div className="skeleton-line medium" /></div>)}
          </div>
        )}
        {data.dayContent && (
          <article className="lesson-content" onClick={handleLessonClick}>
            <h3>{data.dayContent.title}</h3>
            {data.dayContent.date && <p className="mb-20"><span className="status-badge">{data.dayContent.date}</span></p>}
            {blocks.map((b, idx) => b.type === 'question' ? (
              <div key={idx} className="question-card">
                <div dangerouslySetInnerHTML={{ __html: b.content }} />
                <textarea className="lesson-note-box" placeholder="Escribe tu respuesta aquí..." value={notes[`${baseKey}_q${idx}`] ?? ''} onChange={(e) => saveNote(`${baseKey}_q${idx}`, e.target.value)} />
              </div>
            ) : (
              <div key={idx} dangerouslySetInnerHTML={{ __html: b.content }} />
            ))}
            {egwHtml && (
              <section className="egw-card">
                <h4>Comentarios de Elena G. de White</h4>
                <div dangerouslySetInnerHTML={{ __html: egwHtml }} />
              </section>
            )}
          </article>
        )}
      </ContainerFormat>
      <SnackBarFormat message={error ?? ''} type="error" />
    </>
  );
}
