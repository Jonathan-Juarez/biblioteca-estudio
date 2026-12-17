export interface LegalSection {
  title: string;
  paragraphs: string[];
  links?: { label: string; href: string }[];
}

export interface SiteContent {
  privacySections: LegalSection[];
  termsSections: LegalSection[];
}
