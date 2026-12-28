import { useState } from 'react';
import { Copy, Link2, Heart } from '../../../../core/theme/app_icon';
import { ContainerFormat } from '../../../../core/components/ContainerFormat';
import { SnackBarFormat } from '../../../../core/components/SnackBarFormat';
import { getDonationDetails } from '../../../../core/utils/donation_details';

const PAYPAL_BASE = 'https://www.paypal.me/JonathanJuarezV';
const PAYPAL_AMOUNTS = [20, 50, 100] as const;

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
        <p className="donation-intro">Tu aportación voluntaria ayuda a mantener Biblioteca de Estudio gratuita, rápida y sin anuncios.</p>
        <ContainerFormat variant="primary" className="donation-card">
          <div className="donation-title">
            <Heart size={20} aria-hidden="true" />
            <h3>Apoyar con PayPal</h3>
          </div>
          <div className="donation-copy">
            <p>Elige un monto sugerido o ingresa el que desees directamente en PayPal. No se guardan datos de pago en la aplicación.</p>
            <div className="donation-paypal-grid">
              {PAYPAL_AMOUNTS.map((amount) => (
                <a key={amount} className="btn-secondary donation-amount-btn" href={`${PAYPAL_BASE}/${amount}mxn`} target="_blank" rel="noopener noreferrer">
                  <span>${amount} MXN</span>
                  <Link2 size={14} aria-hidden="true" />
                </a>
              ))}
              <a className="btn-primary donation-amount-btn" href={PAYPAL_BASE} target="_blank" rel="noopener noreferrer">
                <span>Otro monto</span>
                <Link2 size={14} aria-hidden="true" />
              </a>
            </div>
          </div>
          <hr className="divider" />
          <div className="donation-title">
            <Copy size={18} aria-hidden="true" />
            <h3>Transferencia bancaria (SPEI)</h3>
          </div>
          <div className="donation-copy">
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
