import { useEffect, useRef, useState, type FormEvent } from 'react';
import { Send, Sparkles, Trash2, X } from 'lucide-react';
import { DonationAction } from '../../../../core/components/DonationAction';
import { SnackBarFormat } from '../../../../core/components/SnackBarFormat';
import { useAi } from '../hooks/useAi';
import type { ChatMessage } from '../../data/sources/ai_remote_source';

interface AiChatBodyProps {
  data: ChatMessage[];
  isLoading: boolean;
  error: string | null;
  onSend: (text: string) => void;
  onClearError?: () => void;
  onDonateClick?: () => void;
}

// Cuerpo compartido de conversación para el drawer de escritorio y la pantalla móvil
export function AiChatBody({ data, isLoading, error, onSend, onClearError, onDonateClick }: AiChatBodyProps) {
  const [prompt, setPrompt] = useState('');

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (!prompt.trim() || isLoading) return;
    const text = prompt.trim();
    setPrompt('');
    onSend(text);
  };

  return (
    <>
      <div className="ai-messages">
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
        <DonationAction className="btn-secondary ai-drawer-donate" onClick={onDonateClick} />
      </div>
      <form className="row-gap" onSubmit={handleSubmit}>
        <input type="text" className="form-input ai-input" placeholder="Pregunta a Uriel..." value={prompt} disabled={isLoading} onChange={(e) => setPrompt(e.target.value)} />
        <button type="submit" className="btn-primary" disabled={isLoading}><Send size={15} /></button>
      </form>
      <SnackBarFormat message={error ?? ''} type="error" onClose={onClearError} />
    </>
  );
}

interface AiDrawerProps {
  open: boolean;
  onOpen: () => void;
  onClose: () => void;
}

// Panel lateral en escritorio/tablet y FAB inteligente que se oculta al bajar scroll
export function AiDrawer({ open, onOpen, onClose }: AiDrawerProps) {
  const { data, isLoading, error, sendMessage, clearHistory, clearError } = useAi();
  const [fabVisible, setFabVisible] = useState(true);
  const lastScrollRef = useRef(0);

  useEffect(() => {
    if (open) return;
    const mainEl = document.querySelector<HTMLElement>('.main-content');
    const getTop = () => (mainEl && mainEl.scrollTop > 0 ? mainEl.scrollTop : window.scrollY);
    lastScrollRef.current = getTop();

    const onScroll = () => {
      const top = getTop();
      const delta = top - lastScrollRef.current;
      if (top <= 24 || delta < -6) setFabVisible(true);
      else if (delta > 8) setFabVisible(false);
      lastScrollRef.current = top;
    };

    mainEl?.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => {
      mainEl?.removeEventListener('scroll', onScroll);
      window.removeEventListener('scroll', onScroll);
    };
  }, [open]);

  if (!open) {
    return (
      <button type="button" aria-label="Abrir Uriel IA" className={`ai-fab ${fabVisible ? '' : 'hidden'}`} onClick={onOpen}>
        <Sparkles size={18} />
      </button>
    );
  }

  return (
    <>
      <div className="drawer-backdrop ai-drawer-backdrop" onClick={onClose} />
      <aside className="ai-drawer">
        <div className="sidebar-header">
          <div className="sidebar-brand"><Sparkles size={18} /><h3>Uriel IA</h3></div>
          <div className="row-gap">
            <button type="button" aria-label="Limpiar chat" className="sidebar-toggle" onClick={clearHistory}><Trash2 size={14} /></button>
            <button type="button" aria-label="Cerrar Uriel IA" className="sidebar-toggle" onClick={onClose}><X size={16} /></button>
          </div>
        </div>
        <AiChatBody data={data} isLoading={isLoading} error={error} onSend={sendMessage} onClearError={clearError} onDonateClick={onClose} />
      </aside>
    </>
  );
}
