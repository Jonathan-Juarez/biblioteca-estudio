import { useCallback, useState } from 'react';
import { HttpError } from '../../../../core/network/http_client';
import { aiLocalSource } from '../../data/sources/ai_local_source';
import { aiRemoteSource } from '../../data/sources/ai_remote_source';
import { AI_API_KEY_REQUIRED, type ChatMessage } from '../../domain/entities/ChatMessage';

// Hook canónico para Uriel IA con historial persistente en localStorage
export function useAi() {
  const [data, setData] = useState<ChatMessage[]>(() => aiLocalSource.getHistory());
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const sendMessage = useCallback(async (prompt: string) => {
    if (!prompt.trim()) return;
    setIsLoading(true);
    setError(null);
    const withUser: ChatMessage[] = [...data, { role: 'user', text: prompt }];
    setData(withUser);
    aiLocalSource.saveHistory(withUser);
    try {
      const reply = await aiRemoteSource.askUriel(prompt, data);
      const next: ChatMessage[] = [...withUser, { role: 'assistant', text: reply }];
      setData(next);
      aiLocalSource.saveHistory(next);
    } catch (err) {
      const message = err instanceof Error ? err.message : '';
      setError(message === AI_API_KEY_REQUIRED
        ? AI_API_KEY_REQUIRED
        : err instanceof HttpError && err.status === 429
          ? 'Uriel está recibiendo muchas consultas. Intenta de nuevo pronto.'
          : 'No se pudo conectar con Uriel. Revisa tu conexión e inténtalo de nuevo.');
    } finally { setIsLoading(false); }
  }, [data]);

  const clearHistory = useCallback(() => {
    setData([]);
    aiLocalSource.clearHistory();
  }, []);

  const clearError = useCallback(() => setError(null), []);

  return { data, isLoading, error, sendMessage, clearHistory, clearError };
}
