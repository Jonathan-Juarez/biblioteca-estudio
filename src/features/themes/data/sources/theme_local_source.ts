import { appStorage } from '../../../../core/storage/app_storage';
import type { BibleTheme } from '../../domain/entities/BibleTheme';

const THEMES_KEY = 'be_themes';

export const themeLocalSource = {
  getThemes(): BibleTheme[] {
    return appStorage.getJson<BibleTheme[]>(THEMES_KEY, []);
  },
  saveThemes(themes: BibleTheme[]): void {
    appStorage.setJson(THEMES_KEY, themes);
  },
};
