import { useEffect, useState } from 'react';
import { PROJECTOR_STORAGE_KEY, projectorChannel, type ProjectorPayload } from '../../../../core/realtime/projector_channel';

// Hook para escuchar eventos de proyección en /projector con respaldo en storage
export function useProjector() {
  const [data, setData] = useState<ProjectorPayload>(() => projectorChannel.getLatest());

  useEffect(() => {
    const unsubscribe = projectorChannel.subscribe((payload) => setData(payload));
    const onStorage = (event: StorageEvent) => {
      if (event.key === PROJECTOR_STORAGE_KEY && event.newValue) setData(projectorChannel.getLatest());
    };
    window.addEventListener('storage', onStorage);
    return () => {
      unsubscribe();
      window.removeEventListener('storage', onStorage);
    };
  }, []);

  return { data };
}
