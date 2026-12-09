import { useState, type FormEvent } from 'react';
import { Send, Sparkles, Trash2, X } from 'lucide-react';
import { DonationAction } from '../../../../core/components/DonationAction';
import { useAi } from '../hooks/useAi';

interface AiDrawerProps {
  open: boolean;
  onOpen: () => void;
  onClose: () => void;
}

// Panel lateral derecho en desktop/tablet (con botón flotante) y pantalla completa en móvil
export function AiDrawer({ open, onOpen, onClose }: AiDrawerProps) {
  const [prompt, setPrompt] = useState('');
  const { data, isLoading, error, sendMessage, clearHistory } = useAi();

  if (!open) {
    return (
      <button type="button" aria-label="Abrir Uriel IA" className="ai-fab" onClick={onOpen}>
        <Sparkles size={18} />
      </button>
    );
  }

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (!prompt.trim() || isLoading) return;
    const text = prompt.trim();
    setPrompt('');
    sendMessage(text);
  };

  return (
    <>
      <div className="drawer-backdrop" onClick={onClose} />
      <aside className="ai-drawer">
        <div className="sidebar-header">
          <div className="sidebar-brand"><Sparkles size={18} /><h3>Uriel IA</h3></div>
          <div className="row-gap">
            <button type="button" aria-label="Limpiar chat" className="sidebar-toggle" onClick={clearHistory}><Trash2 size={14} /></button>
            <button type="button" aria-label="Cerrar Uriel IA" className="sidebar-toggle" onClick={onClose}><X size={16} /></button>
          </div>
        </div>
        <div className="ai-messages">
          {error && <p className="status-badge">{error}</p>}
          {data.length === 0 && <p>Pregúntame sobre el pasaje o la lección de esta semana.</p>}
          {data.map((m, idx) => (
            <div key={idx} className={`ai-msg ${m.role}`}>
              <h4>{m.role === 'user' ? 'Tú' : 'Uriel'}</h4>
              <div dangerouslySetInnerHTML={{ __html: m.text.replace(/\*\*(.*?)\*\*/g, '<strong>$1</strong>').replace(/^\*\s+/gm, '• ').replace(/\n/g, '<br />') }} />
            </div>
          ))}
        </div>
        <div className="ai-drawer-support">
          <span>¿Te sirve la aplicación?</span>
          <DonationAction className="btn-secondary ai-drawer-donate" onClick={onClose} />
        </div>
        <form className="row-gap" onSubmit={handleSubmit}>
          <input type="text" className="form-input ai-input" placeholder="Pregunta a Uriel..." value={prompt} disabled={isLoading} onChange={(e) => setPrompt(e.target.value)} />
          <button type="submit" className="btn-primary" disabled={isLoading}><Send size={15} /></button>
        </form>
      </aside>
    </>
  );
}
