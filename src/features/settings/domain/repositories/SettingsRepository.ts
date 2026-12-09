import type { AppSettings } from '../entities/AppSettings';

// Contrato de persistencia para preferencias de usuario
export interface SettingsRepository {
  getSettings(): Promise<AppSettings>;
  saveSettings(settings: AppSettings): Promise<AppSettings>;
}
