import { BookOpen, MonitorPlay } from '../theme/app_icon';
import { useNavigate } from 'react-router-dom';
import { projectorChannel } from '../realtime/projector_channel';
import { getVersionBadge } from '../utils/bible_constants';
import type { ResolvedReference } from '../utils/bible_reference';
import { settingsLocalSource } from '../../features/settings/data/sources/settings_local_source';

interface VersePreviewDialogProps {
  reference: ResolvedReference | null;
  onClose: () => void;
}

// Diálogo modal reutilizable con scroll y secciones separadas para citas múltiples
export function VersePreviewDialog({ reference, onClose }: VersePreviewDialogProps) {
  const navigate = useNavigate();
  if (!reference) return null;

  const handleProject = () => {
    const allVerses = reference.sections.flatMap((section) => section.verses);
    const content = allVerses.length === 1
      ? allVerses[0].text
      : reference.sections.map((section) => section.verses.map((verse) => `${verse.number} ${verse.text}`).join(' ')).join(' — ');
    const versionLabel = getVersionBadge(settingsLocalSource.read().bibleVersion);
    projectorChannel.send({ type: 'verse', title: reference.title, content, reference: reference.title, versionLabel });
    projectorChannel.openWindow();
  };

  const handleGoToChapter = () => {
    const targetVerse = reference.sections[0]?.verses[0]?.number ?? 1;
    onClose();
    navigate('/app', { state: { book: reference.bookFileName, chapter: reference.chapter, verse: targetVerse } });
  };

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="modal-card" onClick={(e) => e.stopPropagation()}>
        <div className="modal-header">
          <BookOpen size={18} />
          <h3>{reference.title}</h3>
        </div>
        <div className="modal-body">
          {reference.sections.map((sec, idx) => (
            <div key={`${sec.subtitle}_${idx}`} className="mb-20">
              {reference.sections.length > 1 && <h4 className="bible-study-title">{sec.subtitle}</h4>}
              {sec.verses.map((v) => (
                <p key={v.id} className="mb-20">
                  <span className="bible-verse-num">{v.number}</span>
                  <span>{v.text}</span>
                </p>
              ))}
            </div>
          ))}
        </div>
        <div className="row-end">
          <button type="button" className="btn-secondary" onClick={onClose}>Cerrar</button>
          <button type="button" className="btn-primary" onClick={handleGoToChapter}>Ir al capítulo</button>
          <button type="button" className="btn-primary" onClick={handleProject}><MonitorPlay size={15} /><span>Proyectar</span></button>
        </div>
      </div>
    </div>
  );
}
