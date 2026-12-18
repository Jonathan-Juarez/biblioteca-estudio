import { useEffect, useRef, useState, type FormEvent } from 'react';
import { useNavigate } from 'react-router-dom';
import { Send, Sparkles, Trash2, X } from '../../../../core/theme/app_icon';
import { DonationAction } from '../../../../core/components/DonationAction';
import { SnackBarFormat } from '../../../../core/components/SnackBarFormat';
import { sanitizeHtml } from '../../../../core/security/html_sanitizer';
import { AI_API_KEY_REQUIRED, type ChatMessage } from '../../domain/entities/ChatMessage';
import { useAi } from '../hooks/useAi';

interface AiChatBodyProps {
  data: ChatMessage[];
  isLoading: boolean;
  error: string | null;
  onSend: (text: string) => void;
  onClearError?: () => void;
  onDonateClick?: () => void;
  onNavigateToSettings?: () => void;
}

// Cuerpo compartido de conversación para el drawer de escritorio y la pantalla móvil
export function AiChatBody({ data, isLoading, error, onSend, onClearError, onDonateClick, onNavigateToSettings }: AiChatBodyProps) {
  const [prompt, setPrompt] = useState('');
  const messagesRef = useRef<HTMLDivElement>(null);
  const navigate = useNavigate();

  // Mantiene visible el mensaje más reciente al abrir o recibir respuestas
  useEffect(() => {
    const el = messagesRef.current;
    if (el) el.scrollTop = el.scrollHeight;
  }, [data.length]);

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (!prompt.trim() || isLoading) return;
    const text = prompt.trim();
    setPrompt('');
    onSend(text);
  };

  return (
    <>
      <div ref={messagesRef} className="ai-messages">
        {data.length === 0 && <p>Pregúntame sobre el pasaje o la lección de esta semana.</p>}
        {data.map((m, idx) => (
          <div key={idx} className={`ai-msg ${m.role}`}>
            <h4>{m.role === 'user' ? 'Tú' : 'Uriel'}</h4>
            <div dangerouslySetInnerHTML={{ __html: sanitizeHtml(m.text.replace(/\*\*(.*?)\*\*/g, '<strong>$1</strong>').replace(/^\*\s+/gm, '• ').replace(/\n/g, '<br />')) }} />
          </div>
        ))}
      </div>
      {error === AI_API_KEY_REQUIRED ? (
        <div className="ai-key-notice" role="status">
          <h4>Activa Uriel IA</h4>
          <p>Agrega tu clave de Gemini en Configuración para comenzar a conversar.</p>
          <button type="button" className="btn-secondary" onClick={() => { onClearError?.(); onNavigateToSettings?.(); navigate('/app/settings', { state: { highlightGeminiApiKey: true } }); }}>Ir a Configuración</button>
        </div>
      ) : (
        <SnackBarFormat message={error ?? ''} type="error" onClose={onClearError} />
      )}
      <div className="ai-drawer-support">
        <span>¿Te sirve la aplicación?</span>
        <DonationAction className="btn-secondary ai-drawer-donate" onClick={onDonateClick} />
      </div>
      <form className="row-gap" onSubmit={handleSubmit}>
        <input type="text" className="form-input ai-input" placeholder="Pregunta a Uriel..." value={prompt} disabled={isLoading} onChange={(e) => setPrompt(e.target.value)} />
        <button type="submit" className="btn-primary" disabled={isLoading}><Send size={15} /></button>
      </form>
    </>
  );
}

interface AiDrawerProps {
  open: boolean;
  onOpen: () => void;
  onClose: () => void;
}

// Panel lateral en escritorio/tablet y acceso permanente en la barra superior
export function AiDrawer({ open, onOpen, onClose }: AiDrawerProps) {
  const { data, isLoading, error, sendMessage, clearHistory, clearError } = useAi();

  if (!open) {
    return (
      <button type="button" aria-label="Abrir Uriel IA" className="btn-secondary ai-fab" onClick={onOpen}>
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
        <AiChatBody data={data} isLoading={isLoading} error={error} onSend={sendMessage} onClearError={clearError} onDonateClick={onClose} onNavigateToSettings={onClose} />
      </aside>
    </>
  );
}
