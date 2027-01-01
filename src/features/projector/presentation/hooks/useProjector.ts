import { useCallback, useEffect, useState } from 'react';
import { PROJECTOR_STORAGE_KEY, projectorChannel, type ProjectorPayload } from '../../../../core/realtime/projector_channel';

// Hook para escuchar eventos de proyección en /projector con navegación autónoma de diapositivas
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

  const stepSlide = useCallback((delta: number) => {
    if (data.slides && data.slides.length > 0) {
      const currentIdx = (data.slideCurrent ?? 1) - 1;
      const nextIdx = Math.max(0, Math.min(currentIdx + delta, data.slides.length - 1));
      if (nextIdx === currentIdx) return;
      const nextPayload: ProjectorPayload = { ...data.slides[nextIdx], slideCurrent: nextIdx + 1, slideTotal: data.slides.length, slides: data.slides };
      setData(nextPayload);
      projectorChannel.send(nextPayload);
      // Notifica a la ventana principal para sincronizar el audio local con la diapositiva
      projectorChannel.sendCommand(delta > 0 ? 'next' : 'prev');
      return;
    }
    projectorChannel.sendCommand(delta > 0 ? 'next' : 'prev');
  }, [data]);

  return { data, stepSlide };
}
