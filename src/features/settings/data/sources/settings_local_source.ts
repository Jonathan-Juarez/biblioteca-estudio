import { appStorage } from '../../../../core/storage/app_storage';
import { DEFAULT_SETTINGS, isAccentPreset, type AccentPreset, type AppSettings } from '../../domain/entities/AppSettings';

const SETTINGS_KEY = 'be_settings';

export function applyAccentPreset(accentPreset: AccentPreset): void {
  document.documentElement.setAttribute('data-accent', accentPreset);
}

// Fuente local de preferencias en localStorage y DOM
export const settingsLocalSource = {
  read(): AppSettings {
    const saved = appStorage.getJson<Partial<AppSettings>>(SETTINGS_KEY, {});
    return {
      theme: saved.theme ?? appStorage.getTheme(),
      accentPreset: isAccentPreset(saved.accentPreset) ? saved.accentPreset : DEFAULT_SETTINGS.accentPreset,
      fontSize: saved.fontSize ?? DEFAULT_SETTINGS.fontSize,
      bibleVersion: saved.bibleVersion ?? DEFAULT_SETTINGS.bibleVersion,
      ttsRate: saved.ttsRate ?? DEFAULT_SETTINGS.ttsRate,
      ttsVoice: saved.ttsVoice ?? DEFAULT_SETTINGS.ttsVoice,
      geminiApiKey: saved.geminiApiKey ?? DEFAULT_SETTINGS.geminiApiKey,
      projectorBg: saved.projectorBg ?? DEFAULT_SETTINGS.projectorBg,
      projectorScreen: saved.projectorScreen ?? DEFAULT_SETTINGS.projectorScreen,
    };
  },
  write(settings: AppSettings): AppSettings {
    appStorage.setTheme(settings.theme);
    applyAccentPreset(settings.accentPreset);
    appStorage.setJson(SETTINGS_KEY, settings);
    document.documentElement.style.setProperty('--reader-font-size', `${settings.fontSize}px`);
    return settings;
  },
};
