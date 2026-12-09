import type { SiteContentRepository } from '../repositories/SiteContentRepository';

export const GetSiteContent = (repository: SiteContentRepository) => ({
  getSiteContent: () => repository.getSiteContent(),
});
