import { useState, type ChangeEvent } from 'react';
import { Check, Image, Trash2, Upload } from '../../../../core/theme/app_icon';
import { backgroundLocalSource, type CustomBackground } from '../../data/sources/background_local_source';

interface BackgroundsDialogProps {
  open: boolean;
  selectedBg: string;
  onSelect: (bgSrc: string) => void;
  onClose: () => void;
}

const DEFAULT_BGS = Array.from({ length: 12 }, (_, i) => `/data/backgrounds/fondo${i + 1}.avif`);

async function convertImageToAvifOrWebp(file: File): Promise<string> {
  const bitmap = await createImageBitmap(file);
  const canvas = document.createElement('canvas');
  const maxW = 1920;
  const scale = bitmap.width > maxW ? maxW / bitmap.width : 1;
  canvas.width = Math.round(bitmap.width * scale);
  canvas.height = Math.round(bitmap.height * scale);
  const ctx = canvas.getContext('2d');
  ctx?.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
  const avif = canvas.toDataURL('image/avif', 0.8);
  return avif.startsWith('data:image/avif') ? avif : canvas.toDataURL('image/webp', 0.85);
}

// Diálogo visual de Fondos de Presentación en cuadrícula 4x3 con carga AVIF desde PC
export function BackgroundsDialog({ open, selectedBg, onSelect, onClose }: BackgroundsDialogProps) {
  const [customs, setCustoms] = useState<CustomBackground[]>(() => backgroundLocalSource.getCustomBackgrounds());

  if (!open) return null;

  const normalizedSelected = selectedBg.startsWith('data:') || selectedBg.startsWith('/') ? selectedBg : `/data/backgrounds/${selectedBg}`;

  const handleUpload = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const dataUrl = await convertImageToAvifOrWebp(file);
    const next = [{ id: String(Date.now()), name: file.name, dataUrl }, ...customs];
    setCustoms(next);
    backgroundLocalSource.saveCustomBackgrounds(next);
    onSelect(dataUrl);
  };

  const removeCustom = (id: string) => {
    const next = customs.filter((c) => c.id !== id);
    setCustoms(next);
    backgroundLocalSource.saveCustomBackgrounds(next);
  };

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="modal-card modal-wide" onClick={(e) => e.stopPropagation()}>
        <div className="modal-header"><Image size={18} /><h3>Fondos de Presentación</h3></div>
        <p>Personaliza la imagen de fondo para el modo presentación.</p>
        <div className="modal-body bg-grid">
          {DEFAULT_BGS.map((src, idx) => (
            <button key={src} type="button" className={`bg-card ${normalizedSelected === src ? 'active' : ''}`} onClick={() => onSelect(src)}>
              <img src={src} alt={`Fondo ${idx + 1}`} className="bg-thumb" />
              {normalizedSelected === src && <span className="bg-check"><Check size={14} /></span>}
            </button>
          ))}
          {customs.map((c) => (
            <div key={c.id} className={`bg-card ${normalizedSelected === c.dataUrl ? 'active' : ''}`}>
              <img src={c.dataUrl} alt={c.name} className="bg-thumb" onClick={() => onSelect(c.dataUrl)} />
              {normalizedSelected === c.dataUrl && <span className="bg-check"><Check size={14} /></span>}
              <button type="button" aria-label="Eliminar fondo" className="bg-del" onClick={() => removeCustom(c.id)}><Trash2 size={12} /></button>
            </div>
          ))}
        </div>
        <div className="row-between">
          <label className="btn-primary">
            <Upload size={15} /><span>Agregar imagen</span>
            <input type="file" accept="image/*" hidden onChange={handleUpload} />
          </label>
          <button type="button" className="btn-secondary" onClick={onClose}>Cerrar</button>
        </div>
      </div>
    </div>
  );
}
