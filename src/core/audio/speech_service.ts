// Servicio de lectura en voz alta usando Web Speech API con ciclo de estado
export const speechService = {
  isSupported(): boolean { return typeof window !== 'undefined' && 'speechSynthesis' in window; },
  getVoices(): SpeechSynthesisVoice[] { return this.isSupported() ? window.speechSynthesis.getVoices() : []; },
  speak(text: string, rate = 1, onStateChange?: (speaking: boolean) => void, lang = 'es-ES'): void {
    if (!this.isSupported()) return;
    window.speechSynthesis.cancel();
    const utterance = new SpeechSynthesisUtterance(text);
    utterance.lang = lang;
    utterance.rate = rate;
    utterance.onstart = () => onStateChange?.(true);
    utterance.onend = () => onStateChange?.(false);
    utterance.onerror = () => onStateChange?.(false);
    onStateChange?.(true);
    window.speechSynthesis.speak(utterance);
  },
  stop(onStateChange?: (speaking: boolean) => void): void {
    if (this.isSupported()) window.speechSynthesis.cancel();
    onStateChange?.(false);
  },
};
