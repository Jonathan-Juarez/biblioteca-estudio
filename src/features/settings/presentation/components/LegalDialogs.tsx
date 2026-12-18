import { useState } from 'react';
import { Info } from '../../../../core/theme/app_icon';
import type { SiteContent } from '../../../landing/domain/entities/SiteContent';
import { useSiteContent } from '../../../landing/presentation/hooks/useSiteContent';

export type LegalModalType = 'support' | null;

const FEATURES = [
  'Múltiples versiones de la Biblia y modo paralelo',
  'Uriel IA para estudio contextual',
  'Búsqueda rápida por cita, libro o frase',
  'Proyección en pantalla completa y fondos',
  'Temas Bíblicos (concordancia personal para proyectar en cadena)',
  'Escuela Sabática diaria y notas locales',
  'Himnario con letra y video sincronizado',
  'Lemas JA, Diccionario y Material de Apoyo',
];

const SHORTCUTS: ReadonlyArray<{ keys: string; label: string }> = [
  { keys: '↑ / ↓', label: 'Versículo o diapositiva' },
  { keys: '← / →', label: 'Capítulo o diapositiva' },
  { keys: '+ / -', label: 'Tamaño de lectura' },
  { keys: 'B', label: 'Buscador rápido' },
  { keys: 'R', label: 'Lectura RPSP de hoy' },
  { keys: 'P', label: 'Modo presentación' },
  { keys: 'L', label: 'Escuchar o detener voz' },
  { keys: 'T / M', label: 'Temas / Centro de Estudio' },
  { keys: 'F11 / Esc', label: 'Pantalla completa / Cerrar' },
];

export const WHATSAPP_SUPPORT_URL = `https://wa.me/529612412158?text=${encodeURIComponent('Hola, necesito soporte con Biblioteca de Estudio Web: ')}`;

function FeaturesShortcutsContent() {
  return (
    <>
      <p>Herramienta gratuita y local para leer, estudiar y proyectar la Palabra de Dios.</p>
      <h4>Funciones</h4>
      <div className="support-features-grid">
        {FEATURES.map((item) => <div key={item} className="support-feature-item">{item}</div>)}
      </div>
      <h4>Atajos de teclado</h4>
      <div className="support-shortcuts-grid">
        {SHORTCUTS.map((item) => (
          <div key={item.keys} className="support-shortcut-row">
            <kbd className="kbd-badge">{item.keys}</kbd>
            <span>{item.label}</span>
          </div>
        ))}
      </div>
    </>
  );
}

function LegalSections({ data }: { data: SiteContent }) {
  return (
    <>
      <h3 className="mb-20">Política de Privacidad</h3>
      {data.privacySections.map((section) => (
        <section className="legal-section" key={`p_${section.title}`}>
          <h4>{section.title}</h4>
          {section.paragraphs.map((paragraph) => <p key={paragraph}>{paragraph}</p>)}
          {section.links && (
            <div className="row-wrap">
              {section.links.map((link) => (
                <a key={link.href} className="btn-tertiary" href={link.href} target="_blank" rel="noopener noreferrer">{link.label}</a>
              ))}
            </div>
          )}
        </section>
      ))}
      <hr className="divider" />
      <h3 className="mb-20">Términos de Servicio</h3>
      {data.termsSections.map((section) => (
        <section className="legal-section" key={`t_${section.title}`}>
          <h4>{section.title}</h4>
          {section.paragraphs.map((paragraph) => <p key={paragraph}>{paragraph}</p>)}
        </section>
      ))}
    </>
  );
}

// Diálogo de bienvenida (Funciones y atajos -> Privacidad y Términos) y consulta legal desde Configuración
export function LegalConsentDialog({ open, onClose }: { open?: boolean; onClose?: () => void } = {}) {
  const { data, accepted, acceptLegal } = useSiteContent();
  const [step, setStep] = useState<'features' | 'legal'>('features');
  const isReviewMode = typeof onClose === 'function';
  const visible = isReviewMode ? Boolean(open && data) : Boolean(!accepted && data);
  if (!visible || !data) return null;

  const showFeatures = !isReviewMode && step === 'features';

  return (
    <div className="modal-backdrop" onClick={isReviewMode ? onClose : undefined}>
      <div className="modal-card modal-wide" role="dialog" aria-modal="true" aria-labelledby="legal-consent-title" onClick={(e) => e.stopPropagation()}>
        <div className="modal-header">
          <h3 id="legal-consent-title">{showFeatures ? 'Funciones y atajos' : 'Privacidad y Términos de Servicio'}</h3>
        </div>
        <div className="modal-body col-gap legal-content">
          {showFeatures ? <FeaturesShortcutsContent /> : <LegalSections data={data} />}
        </div>
        <div className={showFeatures || isReviewMode ? 'row-end' : 'row-between'}>
          {isReviewMode ? (
            <button type="button" className="btn-secondary" onClick={onClose}>Cerrar</button>
          ) : showFeatures ? (
            <button type="button" className="btn-primary" onClick={() => setStep('legal')}>Siguiente</button>
          ) : (
            <>
              <button type="button" className="btn-secondary" onClick={() => setStep('features')}>Volver</button>
              <button type="button" className="btn-primary" onClick={acceptLegal}>He leído y acepto</button>
            </>
          )}
        </div>
      </div>
    </div>
  );
}

// Diálogo de Funciones y atajos desde Configuración
export function LegalDialogs({ type, onClose }: { type: LegalModalType; onClose: () => void }) {
  if (!type) return null;

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="modal-card modal-wide" role="dialog" aria-modal="true" aria-labelledby="support-modal-title" onClick={(e) => e.stopPropagation()}>
        <div className="modal-header"><Info size={18} /><h3 id="support-modal-title">Funciones y atajos</h3></div>
        <div className="modal-body col-gap">
          <FeaturesShortcutsContent />
        </div>
        <div className="row-end">
          <button type="button" className="btn-secondary" onClick={onClose}>Cerrar</button>
        </div>
      </div>
    </div>
  );
}
