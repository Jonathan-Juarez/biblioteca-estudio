import type { SiteContent } from '../entities/SiteContent';

export interface SiteContentRepository {
  getSiteContent(): Promise<SiteContent>;
}
