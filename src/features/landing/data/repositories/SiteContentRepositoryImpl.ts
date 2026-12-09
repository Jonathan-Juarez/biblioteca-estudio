import type { SiteContentRepository } from '../../domain/repositories/SiteContentRepository';
import { siteContentSource } from '../sources/site_content_source';

export class SiteContentRepositoryImpl implements SiteContentRepository {
  getSiteContent() { return siteContentSource.getSiteContent(); }
}
