export const AI_API_KEY_REQUIRED = 'AI_API_KEY_REQUIRED';

export interface ChatMessage {
  readonly role: 'user' | 'assistant';
  readonly text: string;
}
