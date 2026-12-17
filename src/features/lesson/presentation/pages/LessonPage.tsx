import { useState, type MouseEvent } from 'react';
import { CheckCircle2, Download } from '../../../../core/theme/app_icon';
import { ContainerFormat } from '../../../../core/components/ContainerFormat';
import { sanitizeHtml } from '../../../../core/security/html_sanitizer';
import { NavigationPillFormat } from '../../../../core/components/NavigationPillFormat';
import { SnackBarFormat } from '../../../../core/components/SnackBarFormat';
import { VersePreviewDialog } from '../../../../core/components/VersePreviewDialog';
import { resolveBibleReference, type ResolvedReference } from '../../../../core/utils/bible_reference';
import { useSwipeNavigation } from '../../../../core/utils/use_swipe_navigation';
import { useLesson } from '../hooks/useLesson';

const FULL_DAYS = ['Sábado', 'Domingo', 'Lunes', 'Martes', 'Miércoles', 'Jueves', 'Viernes'];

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

function formatLessonDate(value: string): string {
  const dayFirst = value.match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})$/);
  const date = dayFirst
    ? new Date(Date.UTC(Number(dayFirst[3]), Number(dayFirst[2]) - 1, Number(dayFirst[1]), 12))
    : new Date(value);
  if (Number.isNaN(date.getTime())) return value;
  return new Intl.DateTimeFormat('es-MX', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' }).format(date);
}

// Página de lectura de Escuela Sabática con preguntas inline, EGW separado y diálogo de citas
export function LessonPage() {
  const { data, isLoading, error, clearError, notes, saveNote, downloadedQuarterlies, downloadingId, downloadProgress, downloadQuarterly, selectQuarterly, selectLesson, selectDay } = useLesson();
  const [versePreview, setVersePreview] = useState<ResolvedReference | null>(null);
  const [navTab, setNavTab] = useState<'quarterlies' | 'lessons' | 'days' | null>(null);
  const [toast, setToast] = useState<{ message: string; type: 'success' | 'error' }>({ message: '', type: 'success' });
  const [failedCoverUrl, setFailedCoverUrl] = useState<string | null>(null);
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

  const lessonIdx = data.lessons.findIndex((l) => l.id === data.selectedLesson);
  const activeLesson = lessonIdx >= 0 ? data.lessons[lessonIdx] : null;
  const heroCover = activeLesson?.cover && activeLesson.cover !== failedCoverUrl ? activeLesson.cover : null;
  const pillTitle = dayIdx >= 0 ? `${FULL_DAYS[dayIdx] ?? data.days[dayIdx].title} · Lec. ${lessonIdx >= 0 ? lessonIdx + 1 : 1}` : 'Lección';

  const groupedQuarterlies = Array.from(
    data.quarterlies.reduce((map, q) => {
      const key = q.groupName?.trim() || 'Otros';
      const list = map.get(key) ?? { order: q.groupOrder ?? 999, items: [] };
      list.items.push(q);
      map.set(key, list);
      return map;
    }, new Map<string, { order: number; items: typeof data.quarterlies }>()),
  ).sort((a, b) => a[1].order - b[1].order);

  return (
    <>
      <div className="page-header lesson-appbar"><h2>Escuela Sabática</h2></div>
      {heroCover && data.dayContent && (
        <div className="lesson-reading-width">
          <div className="lesson-cover-hero">
            <img src={heroCover} alt="" className="lesson-header-cover" onError={() => setFailedCoverUrl(heroCover)} />
            <div className="lesson-cover-caption">
              <h3>{data.dayContent.title}</h3>
              {data.dayContent.date && <p>{formatLessonDate(data.dayContent.date)}</p>}
            </div>
          </div>
        </div>
      )}

      {navTab && (
        <div className="modal-backdrop" onClick={() => setNavTab(null)}>
          <div className="modal-card modal-wide" onClick={(e) => e.stopPropagation()}>
            <div className="day-tabs nav-modal-tabs">
              <button type="button" className={`day-tab ${navTab === 'quarterlies' ? 'active' : ''}`} onClick={() => setNavTab('quarterlies')}>Trimestre</button>
              <button type="button" className={`day-tab ${navTab === 'lessons' ? 'active' : ''}`} onClick={() => setNavTab('lessons')}>Lección {lessonIdx >= 0 ? lessonIdx + 1 : 1}</button>
              <button type="button" className={`day-tab ${navTab === 'days' ? 'active' : ''}`} onClick={() => setNavTab('days')}>{dayIdx >= 0 ? FULL_DAYS[dayIdx] ?? data.days[dayIdx].title : 'Día'}</button>
            </div>
            <div className="modal-body col-gap">
              {navTab === 'quarterlies' && groupedQuarterlies.map(([group, info]) => (
                <div key={group} className="col-gap">
                  <h4>{group}</h4>
                  <div className="lesson-cover-grid">
                    {info.items.map((q) => {
                      const isDownloaded = downloadedQuarterlies.includes(q.id);
                      const isDownloading = downloadingId === q.id;
                      return (
                        <div key={q.id} className="lesson-book-wrap">
                          <button type="button" className={`lesson-book-card ${data.selectedQuarterly === q.id ? 'active' : ''}`} onClick={() => { selectQuarterly(q.id); setNavTab('lessons'); }}>
                            {q.cover && <img src={q.cover} alt={q.title} loading="lazy" />}
                            <span>{q.title}</span>
                            <small>{q.humanDate}</small>
                          </button>
                          <button
                            type="button"
                            className={`btn-secondary lesson-download-fab ${isDownloaded ? 'downloaded' : ''}`}
                            title={isDownloaded ? 'Trimestre guardado para usar sin internet' : 'Descargar trimestre para usar sin internet'}
                            aria-label={isDownloaded ? `${q.title} descargado` : `Descargar ${q.title}`}
                            disabled={Boolean(downloadingId)}
                            onClick={async () => {
                              const ok = await downloadQuarterly(q.id);
                              if (ok) setToast({ message: `${q.title} descargado para usar sin conexión.`, type: 'success' });
                            }}
                          >
                            {isDownloading ? <span>{downloadProgress}%</span> : isDownloaded ? <CheckCircle2 size={15} /> : <Download size={15} />}
                          </button>
                        </div>
                      );
                    })}
                  </div>
                </div>
              ))}
              {navTab === 'lessons' && (
                <div className="lesson-cover-grid">
                  {data.lessons.map((l, idx) => (
                    <button key={l.id} type="button" className={`lesson-book-card ${data.selectedLesson === l.id ? 'active' : ''}`} onClick={() => { selectLesson(data.selectedQuarterly, l.id); setNavTab('days'); }}>
                      {l.cover && <img src={l.cover} alt={l.title} loading="lazy" />}
                      <span>{idx + 1}. {l.title}</span>
                      <small>{l.startDate} – {l.endDate}</small>
                    </button>
                  ))}
                </div>
              )}
              {navTab === 'days' && data.days.map((d, idx) => (
                <button key={d.id} type="button" className={`study-row-card ${data.selectedDay === d.id ? 'active' : ''}`} onClick={() => { selectDay(d.id); setNavTab(null); }}>
                  <span>{FULL_DAYS[idx] ?? d.title}</span>
                  <span className="status-badge">{d.title}</span>
                </button>
              ))}
            </div>
            <div className="row-end"><button type="button" className="btn-secondary" onClick={() => setNavTab(null)}>Cerrar</button></div>
          </div>
        </div>
      )}

      <VersePreviewDialog reference={versePreview} onClose={() => setVersePreview(null)} />

      <div className="lesson-reading-width">
        <ContainerFormat>
          <div onTouchStart={swipe.onTouchStart} onTouchEnd={swipe.onTouchEnd}>
            {isLoading && !data.dayContent && (
              <div className="col-gap" aria-busy="true" aria-label="Cargando lección">
                {[1, 2, 3].map((i) => <div key={i} className="skeleton-card"><div className="skeleton-line short" /><div className="skeleton-line" /><div className="skeleton-line medium" /></div>)}
              </div>
            )}
            {data.dayContent && (
              <article key={baseKey} className={`lesson-content ${swipe.animClass}`} onClick={handleLessonClick}>
                {!heroCover && (
                  <>
                    <h3>{data.dayContent.title}</h3>
                    {data.dayContent.date && <p className="mb-20"><span className="status-badge">{data.dayContent.date}</span></p>}
                  </>
                )}
                {blocks.map((b, idx) => b.type === 'question' ? (
                  <div key={idx} className="question-card">
                    <div dangerouslySetInnerHTML={{ __html: sanitizeHtml(b.content) }} />
                    <textarea className="lesson-note-box" placeholder="Escribe tu respuesta aquí..." value={notes[`${baseKey}_q${idx}`] ?? ''} onChange={(e) => saveNote(`${baseKey}_q${idx}`, e.target.value)} />
                  </div>
                ) : (
                  <div key={idx} dangerouslySetInnerHTML={{ __html: sanitizeHtml(b.content) }} />
                ))}
                {formattedEgwHtml && (
                  <>
                    <hr className="divider" />
                    <h3>Comentarios de Elena G. de White</h3>
                    <div dangerouslySetInnerHTML={{ __html: sanitizeHtml(formattedEgwHtml) }} />
                  </>
                )}
              </article>
            )}
          </div>
        </ContainerFormat>
      </div>
      <NavigationPillFormat
        title={pillTitle}
        prevLabel="Día anterior"
        nextLabel="Día siguiente"
        prevDisabled={dayIdx <= 0}
        nextDisabled={dayIdx < 0 || dayIdx >= data.days.length - 1}
        onPrev={() => { if (dayIdx > 0) selectDay(data.days[dayIdx - 1].id); }}
        onNext={() => { if (dayIdx >= 0 && dayIdx < data.days.length - 1) selectDay(data.days[dayIdx + 1].id); }}
        onOpen={() => setNavTab('days')}
      />
      <SnackBarFormat message={error || toast.message} type={error ? 'error' : toast.type} onClose={() => { clearError(); setToast({ message: '', type: 'success' }); }} />
    </>
  );
}
