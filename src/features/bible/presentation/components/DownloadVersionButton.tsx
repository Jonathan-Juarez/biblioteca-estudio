import { useEffect, useRef, useState } from 'react';
import { Download, Trash2 } from '../../../../core/theme/app_icon';

interface DownloadVersionButtonProps {
  label: string;
  downloaded: boolean;
  className?: string;
  onDownload: (onProgress: (pct: number) => void) => Promise<void>;
  onRemove: () => Promise<void>;
  onNotify: (message: string, type: 'success' | 'error') => void;
}

// Botón único de ícono con llenado líquido progresivo y cambio a eliminar al guardar
export function DownloadVersionButton({ label, downloaded, className = '', onDownload, onRemove, onNotify }: DownloadVersionButtonProps) {
  const [downloading, setDownloading] = useState(false);
  const [progress, setProgress] = useState(0);
  const pillRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    pillRef.current?.style.setProperty('--dl-pct', `${downloading ? progress : 0}%`);
  }, [downloading, progress]);

  const handleClick = async () => {
    if (downloading) return;
    if (downloaded) {
      try {
        await onRemove();
        setProgress(0);
        onNotify(`${label} eliminada del dispositivo.`, 'success');
      } catch (err) {
        onNotify(err instanceof Error ? err.message : `No se pudo eliminar ${label}.`, 'error');
      }
      return;
    }
    setDownloading(true);
    setProgress(0);
    try {
      await onDownload((pct) => setProgress(pct));
      onNotify(`${label} guardada para uso sin conexión.`, 'success');
    } catch (err) {
      onNotify(err instanceof Error ? err.message : `No se pudo descargar ${label}.`, 'error');
    } finally {
      setDownloading(false);
      setProgress(0);
    }
  };

  const stateClass = downloading ? 'downloading' : downloaded ? 'saved' : '';
  const actionLabel = downloading ? `Descargando ${label} (${progress}%)` : downloaded ? `Eliminar ${label}` : `Descargar ${label}`;

  return (
    <button
      ref={pillRef}
      type="button"
      title={actionLabel}
      aria-label={actionLabel}
      className={`dl-pill ${stateClass} ${className}`.trim()}
      disabled={downloading}
      onClick={() => void handleClick()}
    >
      {downloading && <span className="dl-pill-fill" aria-hidden="true" />}
      <span className="dl-pill-content">
        {downloading ? <span>{progress}%</span> : downloaded ? <Trash2 size={15} /> : <Download size={15} />}
      </span>
    </button>
  );
}
