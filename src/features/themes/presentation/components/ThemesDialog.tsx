import { useState } from 'react';
import { BookMarked, MonitorPlay, Pencil, Plus, Trash2 } from '../../../../core/theme/app_icon';
import { validateAndResolveBibleReference } from '../../../../core/utils/bible_reference';
import { themeLocalSource } from '../../data/sources/theme_local_source';
import type { BibleTheme } from '../../domain/entities/BibleTheme';

interface ThemesDialogProps {
  open: boolean;
  activeThemeId?: string | null;
  onClose: () => void;
  onSelectThemeQuote: (theme: BibleTheme, refText: string) => void;
  onToggleTheme: (theme: BibleTheme) => void;
  onNotify: (msg: string, type?: 'success' | 'error' | 'info') => void;
}

// Diálogo de concordancia bíblica "Mis Temas" con validación de citas y activación
export function ThemesDialog({ open, activeThemeId, onClose, onSelectThemeQuote, onToggleTheme, onNotify }: ThemesDialogProps) {
  const [themes, setThemes] = useState<BibleTheme[]>(() => themeLocalSource.getThemes());
  const [editing, setEditing] = useState<BibleTheme | null>(null);
  const [refInput, setRefInput] = useState('');

  if (!open) return null;

  const persist = (next: BibleTheme[]) => {
    setThemes(next);
    themeLocalSource.saveThemes(next);
  };

  const handleAddRef = async () => {
    const trimmed = refInput.trim();
    if (!trimmed || !editing) return;
    const res = await validateAndResolveBibleReference(trimmed);
    if (!res.isReferenceSyntax || res.error || !res.reference) {
      onNotify(res.error ?? 'Ingresa una cita bíblica válida (ej. Juan 3:16).', 'error');
      return;
    }
    setEditing({ ...editing, refs: [...editing.refs, res.reference.title] });
    setRefInput('');
  };

  const saveTheme = () => {
    if (!editing || !editing.name.trim()) return;
    const exists = themes.some((t) => t.id === editing.id);
    const next = exists ? themes.map((t) => (t.id === editing.id ? editing : t)) : [editing, ...themes];
    persist(next);
    setEditing(null);
    onNotify('Tema guardado.', 'success');
  };

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="modal-card modal-wide" onClick={(e) => e.stopPropagation()}>
        <div className="modal-header row-between">
          <div className="row-gap"><BookMarked size={18} /><h3>Mis Temas</h3></div>
          {!editing && (
            <button type="button" className="btn-primary" onClick={() => setEditing({ id: String(Date.now()), name: '', refs: [], notes: '' })}>
              <Plus size={15} /><span>Nuevo Tema</span>
            </button>
          )}
        </div>
        <div className="modal-body col-gap">
          {editing ? (
            <>
              <input type="text" className="form-input" placeholder="Nombre del tema" value={editing.name} onChange={(e) => setEditing({ ...editing, name: e.target.value })} />
              <div className="row-gap">
                <input type="text" className="form-input" placeholder="Cita a agregar (ej. Juan 3:16)" value={refInput} onChange={(e) => setRefInput(e.target.value)} />
                <button type="button" className="btn-primary" onClick={handleAddRef}>Agregar cita</button>
              </div>
              <div className="recent-chips">
                {editing.refs.map((r, i) => (
                  <button key={i} type="button" className="chip-btn" onClick={() => setEditing({ ...editing, refs: editing.refs.filter((_, idx) => idx !== i) })}>{r} ×</button>
                ))}
              </div>
              <textarea className="lesson-note-box" placeholder="Notas generales..." value={editing.notes} onChange={(e) => setEditing({ ...editing, notes: e.target.value })} />
            </>
          ) : themes.length === 0 ? (
            <p>No hay temas aún. Crea uno nuevo.</p>
          ) : (
            themes.map((t) => (
              <div key={t.id} className="question-card">
                <div className="row-between">
                  <h3>{t.name}</h3>
                  <div className="row-gap">
                    {t.refs.length > 0 && (
                      <button type="button" className={`chip-btn row-gap ${activeThemeId === t.id ? 'active' : ''}`} onClick={() => { onToggleTheme(t); onClose(); }}>
                        <MonitorPlay size={13} /><span>{activeThemeId === t.id ? 'Presentando' : 'Proyectar'}</span>
                      </button>
                    )}
                    <button type="button" aria-label="Editar tema" className="btn-secondary" onClick={() => setEditing(t)}><Pencil size={14} /></button>
                    <button type="button" aria-label="Eliminar tema" className="btn-danger-icon" onClick={() => { persist(themes.filter((x) => x.id !== t.id)); onNotify('Tema eliminado.', 'info'); }}><Trash2 size={14} /></button>
                  </div>
                </div>
                {t.refs.length > 0 && (
                  <div className="recent-chips">
                    {t.refs.map((r, idx) => (
                      <button key={idx} type="button" className="chip-btn" onClick={() => { onSelectThemeQuote(t, r); onClose(); }}>{r}</button>
                    ))}
                  </div>
                )}
                {t.notes && <p>{t.notes}</p>}
              </div>
            ))
          )}
        </div>
        <div className="row-end">
          {editing ? (
            <>
              <button type="button" className="btn-secondary" onClick={() => setEditing(null)}>Cancelar</button>
              <button type="button" className="btn-primary" onClick={saveTheme}>Guardar tema</button>
            </>
          ) : (
            <button type="button" className="btn-secondary" onClick={onClose}>Cerrar</button>
          )}
        </div>
      </div>
    </div>
  );
}
