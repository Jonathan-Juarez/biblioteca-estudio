import { ContainerFormat } from '../../../../core/components/ContainerFormat';
import { SnackBarFormat } from '../../../../core/components/SnackBarFormat';
import type { SiteContent } from '../../domain/entities/SiteContent';
import { useSiteContent } from '../hooks/useSiteContent';

function LegalSections({ data }: { data: SiteContent }) {
  return (
    <>
      <h3 className="mb-20">Política de Privacidad</h3>
      {data.privacySections.map((section) => (
        <section className="legal-section" key={`p_${section.title}`}>
          <h4>{section.title}</h4>
          {section.paragraphs.map((paragraph) => <p key={paragraph}>{paragraph}</p>)}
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

// Vista unificada de Política de Privacidad y Términos de Servicio
export function LegalPage() {
  const { data, isLoading, error } = useSiteContent();
  if (isLoading) {
    return (
      <>
        <div className="page-header"><h2>Privacidad y Términos</h2></div>
        <ContainerFormat variant="primary" className="legal-content">
          <div className="col-gap" aria-busy="true" aria-label="Cargando documento">
            {[1, 2].map((i) => <div key={i} className="skeleton-card"><div className="skeleton-line short" /><div className="skeleton-line" /><div className="skeleton-line medium" /></div>)}
          </div>
        </ContainerFormat>
      </>
    );
  }
  if (error || !data) {
    return (
      <>
        <div className="page-header"><h2>Privacidad y Términos</h2></div>
        <SnackBarFormat message={error ?? 'No se pudo cargar el documento.'} type="error" />
      </>
    );
  }

  return (
    <>
      <div className="page-header"><h2>Privacidad y Términos</h2></div>
      <p className="legal-notice">La aplicación funciona localmente; no hay cuentas, sincronización en la nube ni pagos integrados.</p>
      <ContainerFormat variant="primary" className="legal-content">
        <LegalSections data={data} />
      </ContainerFormat>
    </>
  );
}

// Diálogo inicial de primera vez con Privacidad y Términos juntos
export function LegalConsentDialog() {
  const { data, accepted, acceptLegal } = useSiteContent();
  if (accepted || !data) return null;

  return (
    <div className="modal-backdrop">
      <div className="modal-card modal-wide" role="dialog" aria-modal="true" aria-labelledby="legal-consent-title">
        <div className="modal-header"><h3 id="legal-consent-title">Privacidad y Términos de Servicio</h3></div>
        <div className="modal-body legal-content">
          <LegalSections data={data} />
        </div>
        <div className="row-end">
          <button type="button" className="btn-primary" onClick={acceptLegal}>He leído y acepto</button>
        </div>
      </div>
    </div>
  );
}
