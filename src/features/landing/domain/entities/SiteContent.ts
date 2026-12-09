export interface LegalSection {
  title: string;
  paragraphs: string[];
}

export interface SiteContent {
  privacySections: LegalSection[];
  termsSections: LegalSection[];
}
