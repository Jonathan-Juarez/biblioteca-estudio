import { ContainerFormat } from '../../../../core/components/ContainerFormat';
import { SnackBarFormat } from '../../../../core/components/SnackBarFormat';
import { useSiteContent } from '../hooks/useSiteContent';

export function LegalPage({ type }: { type: 'privacy' | 'terms' }) {
  const { data, isLoading, error } = useSiteContent();
  const isPrivacy = type === 'privacy';
  const title = isPrivacy ? 'Política de Privacidad' : 'Términos de Servicio';
  if (isLoading) return <p className="status-badge" aria-busy="true">Cargando documento…</p>;
  if (error || !data) {
    return (
      <>
        <div className="page-header"><h2>{title}</h2></div>
        <SnackBarFormat message={error ?? 'No se pudo cargar el documento.'} type="error" />
      </>
    );
  }
  const sections = isPrivacy ? data.privacySections : data.termsSections;

  return (
    <>
      <div className="page-header"><h2>{title}</h2></div>
      <p className="legal-notice">La aplicación funciona localmente; no hay cuentas, sincronización en la nube ni pagos integrados.</p>
      <ContainerFormat variant="primary" className="legal-content">
        {sections.map((section) => (
          <section className="legal-section" key={section.title}>
            <h3>{section.title}</h3>
            {section.paragraphs.map((paragraph) => <p key={paragraph}>{paragraph}</p>)}
          </section>
        ))}
      </ContainerFormat>
    </>
  );
}
