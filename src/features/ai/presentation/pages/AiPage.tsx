import { Trash2 } from '../../../../core/theme/app_icon';
import { useAi } from '../hooks/useAi';
import { AiChatBody } from '../components/AiDrawer';

// Pantalla dedicada de Uriel IA (usada en móvil y accesible en /app/ai)
export function AiPage() {
  const { data, isLoading, error, sendMessage, clearHistory, clearError } = useAi();

  return (
    <div className="ai-page">
      <div className="page-header row-between">
        <h2>Uriel IA</h2>
        <button type="button" aria-label="Limpiar chat" className="sidebar-toggle" onClick={clearHistory}>
          <Trash2 size={14} />
        </button>
      </div>
      <AiChatBody data={data} isLoading={isLoading} error={error} onSend={sendMessage} onClearError={clearError} />
    </div>
  );
}
