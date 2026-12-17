import type { ThemeMode } from '../../../../core/storage/app_storage';

export const ACCENT_PRESETS = [
  { id: 'blue', label: 'Azul clásico' },
  { id: 'gold', label: 'Oro de marca' },
  { id: 'forest', label: 'Verde bosque' },
  { id: 'plum', label: 'Ciruela' },
  { id: 'terracotta', label: 'Terracota' },
] as const;

export type AccentPreset = typeof ACCENT_PRESETS[number]['id'];
export const isAccentPreset = (value: unknown): value is AccentPreset =>
  typeof value === 'string' && ACCENT_PRESETS.some(({ id }) => id === value);

// Entidad de preferencias globales de la aplicación
export interface AppSettings {
  readonly theme: ThemeMode;
  readonly accentPreset: AccentPreset;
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
  accentPreset: 'blue',
  fontSize: 18,
  bibleVersion: 'rv1960',
  ttsRate: 1,
  ttsVoice: '',
  geminiApiKey: '',
  projectorBg: 'fondo1.avif',
  projectorScreen: 'primary',
};
