import { useCallback, useEffect, useState } from 'react';
import type { SiteContent } from '../../domain/entities/SiteContent';
import { SiteContentRepositoryImpl } from '../../data/repositories/SiteContentRepositoryImpl';
import { siteContentSource } from '../../data/sources/site_content_source';
import { GetSiteContent } from '../../domain/usecases/GetSiteContent';

const useCases = GetSiteContent(new SiteContentRepositoryImpl());

export function useSiteContent() {
  const [data, setData] = useState<SiteContent | null>(null);
  const [accepted, setAccepted] = useState<boolean>(() => siteContentSource.isLegalAccepted());
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let isMounted = true;
    Promise.resolve().then(() => useCases.getSiteContent()).then((content) => {
      if (isMounted) setData(content);
    }).catch((err: unknown) => {
      if (isMounted) setError(err instanceof Error ? err.message : 'No se pudo cargar el contenido del sitio.');
    }).finally(() => {
      if (isMounted) setIsLoading(false);
    });
    return () => { isMounted = false; };
  }, []);

  const acceptLegal = useCallback(() => {
    siteContentSource.acceptLegal();
    setAccepted(true);
    window.dispatchEvent(new Event('be:legal-accepted'));
  }, []);

  return { data, accepted, isLoading, error, acceptLegal };
}
