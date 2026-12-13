import { useState, type MouseEvent } from 'react';
import { ContainerFormat } from '../../../../core/components/ContainerFormat';
import { SnackBarFormat } from '../../../../core/components/SnackBarFormat';
import { VersePreviewDialog } from '../../../../core/components/VersePreviewDialog';
import { resolveBibleReference, type ResolvedReference } from '../../../../core/utils/bible_reference';
import { useSwipeNavigation } from '../../../../core/utils/use_swipe_navigation';
import { useLesson } from '../hooks/useLesson';

const SHORT_DAYS = ['Sab', 'Dom', 'Lun', 'Mar', 'Mie', 'Jue', 'Vie'];

// Separa el contenido principal y los comentarios de Elena G. de White
function splitEgwHtml(html: string): { mainHtml: string; egwHtml: string } {
  const marker = /(?:<hr\s*\/?>\s*)?(?:<h[1-6][^>]*>[^<]*(?:Elena\s+(?:G\.?\s*)?(?:de\s+)?White|Elena\s+G\.?\s*W\.?|EGW)[^<]*<\/h[1-6]>|<p[^>]*>\s*(?:<strong[^>]*>)?\s*(?:Comentarios?|Notas?)\s*(?:de\s+)?(?:Elena\s+(?:G\.?\s*)?(?:de\s+)?White|Elena\s+G\.?\s*W\.?|EGW)\s*(?:<\/strong>)?\s*(?:<\/p>|<br\s*\/?>))/i;
  const match = html.match(marker);
  if (!match || match.index === undefined) return { mainHtml: html, egwHtml: '' };
  const mainHtml = html.slice(0, match.index).trim();
  if (!mainHtml) return { mainHtml: html, egwHtml: '' };
  const rawEgw = html.slice(match.index + match[0].length).trim();
  const egwHtml = rawEgw.startsWith('</p>') ? `<p>${rawEgw.slice(4)}` : rawEgw;
  return { mainHtml, egwHtml };
}

// Separa enlaces con múltiples citas bíblicas (ej. "Joel 2:28-32; Apocalipsis 12:17; 19:10") en enlaces individuales
function splitMultiRefLinks(html: string): string {
  return html.replace(/<a\b([^>]*)>([\s\S]*?)<\/a>/gi, (full, attrs: string, inner: string) => {
    const text = inner.replace(/<[^>]+>/g, '').trim();
    if (!/;\s*(?:\d?\s*[A-Za-zÁÉÍÓÚáéíóúñÑ.]+\s+)?\d+[:.]\d+/.test(text)) return full;
    let lastBook = '';
    return text.split(';').map((raw) => {
      const part = raw.trim();
      if (!part) return '';
      const bookMatch = part.match(/^(\d?\s*[A-Za-zÁÉÍÓÚáéíóúñÑ.]+(?:\s+(?:de|del|la)\s+[A-Za-zÁÉÍÓÚáéíóúñÑ.]+)?)\s+\d/i);
      if (bookMatch) lastBook = bookMatch[1].trim();
      const ref = !bookMatch && lastBook && /^\d/.test(part) ? `${lastBook} ${part}` : part;
      return `<a${attrs} data-ref="${ref.replace(/"/g, '&quot;')}">${part}</a>`;
    }).filter(Boolean).join('; ');
  });
}

// Divide el HTML de Adventech en bloques de texto y preguntas (<code>...</code>), envolviendo tablas y separando citas
function splitLessonBlocks(html: string): Array<{ type: 'html' | 'question'; content: string }> {
  const wrapped = splitMultiRefLinks(html).replace(/<table([\s\S]*?)<\/table>/gi, '<div class="lesson-table-wrap"><table$1</table></div>');
  const parts = wrapped.split(/(<code[^>]*>[\s\S]*?<\/code>)/gi);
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
  const dayIdx = data.days.findIndex((d) => d.id === data.selectedDay);
  const swipe = useSwipeNavigation(
    () => { if (dayIdx > 0) selectDay(data.days[dayIdx - 1].id); },
    () => { if (dayIdx >= 0 && dayIdx < data.days.length - 1) selectDay(data.days[dayIdx + 1].id); },
  );

  const handleLessonClick = async (e: MouseEvent<HTMLDivElement>) => {
    const link = (e.target as HTMLElement).closest('a');
    if (!link) return;
    e.preventDefault();
    const resolved = await resolveBibleReference(link.getAttribute('data-ref') || link.textContent?.trim() || '');
    if (resolved) setVersePreview(resolved);
  };

  const { mainHtml, egwHtml } = data.dayContent ? splitEgwHtml(data.dayContent.content) : { mainHtml: '', egwHtml: '' };
  const blocks = mainHtml ? splitLessonBlocks(mainHtml) : [];
  const formattedEgwHtml = egwHtml ? splitMultiRefLinks(egwHtml) : '';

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
        <div onTouchStart={swipe.onTouchStart} onTouchEnd={swipe.onTouchEnd}>
          {isLoading && !data.dayContent && (
            <div className="col-gap" aria-busy="true" aria-label="Cargando lección">
              {[1, 2, 3].map((i) => <div key={i} className="skeleton-card"><div className="skeleton-line short" /><div className="skeleton-line" /><div className="skeleton-line medium" /></div>)}
            </div>
          )}
          {data.dayContent && (
            <article key={baseKey} className={`lesson-content ${swipe.animClass}`} onClick={handleLessonClick}>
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
            {formattedEgwHtml && (
              <>
                <hr className="divider" />
                <h3>Comentarios de Elena G. de White</h3>
                <div dangerouslySetInnerHTML={{ __html: formattedEgwHtml }} />
              </>
            )}
          </article>
          )}
        </div>
      </ContainerFormat>
      <SnackBarFormat message={error ?? ''} type="error" />
    </>
  );
}
