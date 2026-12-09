import { appStorage } from '../../../../core/storage/app_storage';
import type { ChatMessage } from './ai_remote_source';

const HISTORY_KEY = 'be_ai_history';

export const aiLocalSource = {
  getHistory(): ChatMessage[] {
    return appStorage.getJson<ChatMessage[]>(HISTORY_KEY, []);
  },
  saveHistory(messages: ChatMessage[]): void {
    appStorage.setJson(HISTORY_KEY, messages);
  },
  clearHistory(): void {
    appStorage.remove(HISTORY_KEY);
  },
};
