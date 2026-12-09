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

const DEFAULT_DONATION_DETAILS: DonationDetails = {
  clabe: '722969010945284895',
  beneficiary: 'Jonathan Jahaziel Juarez Villatoro',
  institution: 'Mercado Pago W',
  concept: 'Donación voluntaria - BE',
};

export function getDonationDetails(): DonationConfiguration {
  const clabe = import.meta.env.VITE_DONATION_CLABE?.replace(/\s/g, '') || DEFAULT_DONATION_DETAILS.clabe;
  const beneficiary = import.meta.env.VITE_DONATION_BENEFICIARY?.trim() || DEFAULT_DONATION_DETAILS.beneficiary;
  const institution = import.meta.env.VITE_DONATION_INSTITUTION?.trim() || DEFAULT_DONATION_DETAILS.institution;
  const concept = import.meta.env.VITE_DONATION_CONCEPT?.trim() || DEFAULT_DONATION_DETAILS.concept;

  if (!/^\d{18}$/.test(clabe) || !beneficiary || !institution) {
    return {
      details: null,
      error: 'Revisa la configuración: se requiere una CLABE de 18 dígitos, beneficiario e institución.',
    };
  }

  return { details: { clabe, beneficiary, institution, concept }, error: null };
}
