import { useCallback, useEffect, useState } from 'react';
import { materialLocalSource, type MaterialCategory, type MaterialItem, type MaterialPosition } from '../../data/sources/material_local_source';

// Hook canónico para Material de Apoyo (catálogo base, materiales y categorías propias)
export function useMaterialApoyo() {
  const [data, setData] = useState<MaterialItem[]>([]);
  const [customs, setCustoms] = useState<MaterialItem[]>(() => materialLocalSource.getCustomMaterials());
  const [customCategories, setCustomCategories] = useState<MaterialCategory[]>(() => materialLocalSource.getCustomCategories());
  const [position] = useState(() => materialLocalSource.getPosition());
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let isMounted = true;
    Promise.resolve().then(async () => {
      setIsLoading(true);
      setError(null);
      try {
        const items = await materialLocalSource.getDefaultMaterials();
        if (isMounted) setData(items);
      } catch (err) {
        if (isMounted) setError(err instanceof Error ? err.message : 'Error al cargar materiales');
      } finally { if (isMounted) setIsLoading(false); }
    });
    return () => { isMounted = false; };
  }, []);

  const saveCustoms = useCallback((next: MaterialItem[]) => {
    setCustoms(next);
    materialLocalSource.saveCustomMaterials(next);
  }, []);

  const saveCategories = useCallback((next: MaterialCategory[]) => {
    setCustomCategories(next);
    materialLocalSource.saveCustomCategories(next);
  }, []);

  const savePosition = useCallback((next: MaterialPosition) => materialLocalSource.savePosition(next), []);
  const clearError = useCallback(() => setError(null), []);

  return { data, customs, customCategories, position, isLoading, error, saveCustoms, saveCategories, savePosition, clearError };
}
