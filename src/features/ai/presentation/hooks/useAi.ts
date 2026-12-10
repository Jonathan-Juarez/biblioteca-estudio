import { useCallback, useState } from 'react';
import { aiLocalSource } from '../../data/sources/ai_local_source';
import { aiRemoteSource, type ChatMessage } from '../../data/sources/ai_remote_source';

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
      setError(err instanceof Error ? err.message : 'Error al consultar Uriel IA');
    } finally { setIsLoading(false); }
  }, [data]);

  const clearHistory = useCallback(() => {
    setData([]);
    aiLocalSource.clearHistory();
  }, []);

  const clearError = useCallback(() => setError(null), []);

  return { data, isLoading, error, sendMessage, clearHistory, clearError };
}
