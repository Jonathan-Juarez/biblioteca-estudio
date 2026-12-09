import type { AppSettings } from '../entities/AppSettings';
import type { SettingsRepository } from '../repositories/SettingsRepository';

// Casos de uso para lectura y actualización de preferencias
export const SettingsUseCases = (repo: SettingsRepository) => ({
  getSettings: () => repo.getSettings(),
  saveSettings: (settings: AppSettings) => repo.saveSettings(settings),
});
