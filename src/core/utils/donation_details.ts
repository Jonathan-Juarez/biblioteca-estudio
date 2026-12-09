export interface DonationDetails {
  clabe: string;
  beneficiary: string;
  institution: string;
  concept: string;
}

export interface DonationConfiguration {
  details: DonationDetails | null;
  error: string | null;
}

export function getDonationDetails(): DonationConfiguration {
  const clabe = import.meta.env.VITE_DONATION_CLABE?.replace(/\s/g, '') ?? '';
  const beneficiary = import.meta.env.VITE_DONATION_BENEFICIARY?.trim() ?? '';
  const institution = import.meta.env.VITE_DONATION_INSTITUTION?.trim() ?? '';
  const concept = import.meta.env.VITE_DONATION_CONCEPT?.trim()
    || 'Donación voluntaria - Biblioteca de Estudio';

  if (!clabe && !beneficiary && !institution) return { details: null, error: null };
  if (!/^\d{18}$/.test(clabe) || !beneficiary || !institution) {
    return {
      details: null,
      error: 'Revisa la configuración: se requiere una CLABE de 18 dígitos, beneficiario e institución.',
    };
  }

  return {
    details: { clabe, beneficiary, institution, concept },
    error: null,
  };
}
