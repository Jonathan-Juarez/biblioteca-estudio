import type { AppSettings } from '../../domain/entities/AppSettings';
import type { SettingsRepository } from '../../domain/repositories/SettingsRepository';
import { settingsLocalSource } from '../sources/settings_local_source';

// Implementación concreta del repositorio de configuración
export class SettingsRepositoryImpl implements SettingsRepository {
  async getSettings(): Promise<AppSettings> { return settingsLocalSource.read(); }
  async saveSettings(settings: AppSettings): Promise<AppSettings> { return settingsLocalSource.write(settings); }
}
