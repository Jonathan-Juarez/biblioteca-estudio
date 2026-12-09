import { useEffect, useState } from 'react';
import { projectorChannel, type ProjectorPayload } from '../../../../core/realtime/projector_channel';

// Hook para escuchar eventos de proyección en /projector
export function useProjector() {
  const [data, setData] = useState<ProjectorPayload>(() => projectorChannel.getLatest());

  useEffect(() => {
    const unsubscribe = projectorChannel.subscribe((payload) => setData(payload));
    return unsubscribe;
  }, []);

  return { data };
}
