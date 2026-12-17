import { useState } from 'react';
import { Copy, Heart } from '../../../../core/theme/app_icon';
import { ContainerFormat } from '../../../../core/components/ContainerFormat';
import { SnackBarFormat } from '../../../../core/components/SnackBarFormat';
import { getDonationDetails } from '../../../../core/utils/donation_details';

export function DonationPage() {
  const donation = getDonationDetails();
  const donationDetails = donation.details;
  const [toast, setToast] = useState<{ message: string; type: 'success' | 'error' }>({ message: '', type: 'success' });

  async function copyClabe(clabe: string) {
    if (!navigator.clipboard) {
      setToast({ message: 'No se pudo copiar. Selecciona la CLABE para copiarla manualmente.', type: 'error' });
      return;
    }
    try {
      await navigator.clipboard.writeText(clabe);
      setToast({ message: 'CLABE copiada.', type: 'success' });
    } catch {
      setToast({ message: 'No se pudo copiar. Selecciona la CLABE para copiarla manualmente.', type: 'error' });
    }
  }

  return (
    <>
      <div className="page-header"><h2>Aportación voluntaria</h2></div>
      <div className="donation-page">
        <p className="donation-intro">Si Biblioteca de Estudio acompaña tu estudio, puedes contribuir a que siga creciendo y llegue a más personas. Cada aportación ayuda a sostener su mantenimiento y el desarrollo de nuevas herramientas.</p>
        <ContainerFormat variant="primary" className="donation-card">
          <div className="donation-title">
            <Heart size={20} aria-hidden="true" />
            <h3>Tu apoyo hace la diferencia</h3>
          </div>
          <div className="donation-copy">
            <p>La transferencia es voluntaria. Gracias por ayudar a mantener este espacio y hacerlo cada vez más útil para quienes estudian la Biblia.</p>
            {donationDetails ? (
              <dl className="donation-details">
                <div><dt>Beneficiario</dt><dd>{donationDetails.beneficiary}</dd></div>
                <div><dt>Institución</dt><dd>{donationDetails.institution}</dd></div>
                <div className="donation-clabe">
                  <dt>CLABE</dt>
                  <dd>
                    <code>{donationDetails.clabe}</code>
                    <button className="btn-secondary" type="button" onClick={() => void copyClabe(donationDetails.clabe)}>
                      <Copy size={15} aria-hidden="true" /> Copiar
                    </button>
                  </dd>
                </div>
                <div><dt>Concepto</dt><dd>{donationDetails.concept}</dd></div>
              </dl>
            ) : (
              <p>Los datos para transferencia aún no están configurados.</p>
            )}
          </div>
        </ContainerFormat>
      </div>
      <SnackBarFormat
        message={toast.message || donation.error || ''}
        type={toast.message ? toast.type : 'error'}
        onClose={() => setToast({ message: '', type: 'success' })}
      />
    </>
  );
}
