import type { ThemeMode } from '../../../../core/storage/app_storage';

// Entidad de preferencias globales de la aplicación
export interface AppSettings {
  readonly theme: ThemeMode;
  readonly fontSize: number;
  readonly bibleVersion: string;
  readonly ttsRate: number;
  readonly ttsVoice: string;
  readonly geminiApiKey: string;
  readonly projectorBg: string;
  readonly projectorScreen: 'primary' | 'secondary';
}

export const DEFAULT_SETTINGS: AppSettings = {
  theme: 'dark',
  fontSize: 18,
  bibleVersion: 'rv1960',
  ttsRate: 1,
  ttsVoice: '',
  geminiApiKey: '',
  projectorBg: 'fondo1.avif',
  projectorScreen: 'primary',
};
