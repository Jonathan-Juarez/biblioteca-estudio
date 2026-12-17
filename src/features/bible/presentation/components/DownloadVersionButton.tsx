import { useEffect, useRef, useState } from 'react';
import { Check, Download, Trash2 } from '../../../../core/theme/app_icon';

interface DownloadVersionButtonProps {
  label: string;
  downloaded: boolean;
  onDownload: (onProgress: (pct: number) => void) => Promise<void>;
  onRemove: () => Promise<void>;
  onNotify: (message: string, type: 'success' | 'error') => void;
}

// Botón tipo píldora con animación de llenado líquido y progreso real (0% a 100%)
export function DownloadVersionButton({ label, downloaded, onDownload, onRemove, onNotify }: DownloadVersionButtonProps) {
  const [downloading, setDownloading] = useState(false);
  const [progress, setProgress] = useState(0);
  const pillRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    pillRef.current?.style.setProperty('--dl-pct', `${downloaded ? 100 : progress}%`);
  }, [downloaded, progress]);

  const handleDownload = async () => {
    if (downloading || downloaded) return;
    setDownloading(true);
    setProgress(0);
    try {
      await onDownload((pct) => setProgress(pct));
      onNotify(`${label} guardada para uso sin conexión.`, 'success');
    } catch (err) {
      onNotify(err instanceof Error ? err.message : `No se pudo descargar ${label}.`, 'error');
    } finally { setDownloading(false); }
  };

  const handleRemove = async () => {
    try {
      await onRemove();
      setProgress(0);
      onNotify(`${label} eliminada del dispositivo.`, 'success');
    } catch (err) {
      onNotify(err instanceof Error ? err.message : `No se pudo eliminar ${label}.`, 'error');
    }
  };

  if (downloaded && !downloading) {
    return (
      <div className="row-gap">
        <span className="dl-pill saved"><Check size={13} /><span>Guardada</span></span>
        <button type="button" aria-label={`Eliminar ${label}`} className="btn-danger-icon" onClick={() => void handleRemove()}><Trash2 size={14} /></button>
      </div>
    );
  }

  return (
    <button ref={pillRef} type="button" className={`dl-pill ${downloading ? 'downloading' : ''}`} disabled={downloading} onClick={() => void handleDownload()}>
      <span className="dl-pill-fill" aria-hidden="true" />
      <span className="dl-pill-content">
        {downloading ? <><span>Descargando</span><span>{progress}%</span></> : <><Download size={13} /><span>Descargar</span></>}
      </span>
    </button>
  );
}
