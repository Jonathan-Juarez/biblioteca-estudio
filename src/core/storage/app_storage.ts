// Servicio centralizado para persistencia local en navegador
export type ThemeMode = 'system' | 'light' | 'dark';

const THEME_KEY = 'pref_theme';
export const STUDY_POSITIONS_KEY = 'be_study_positions';

export const isJsonObject = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null && !Array.isArray(value);

const resolveTheme = (mode: ThemeMode): 'light' | 'dark' =>
  mode === 'system' ? (window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light') : mode;

export const appStorage = {
  getTheme(): ThemeMode {
    const saved = localStorage.getItem(THEME_KEY);
    return saved === 'light' || saved === 'dark' || saved === 'system' ? saved : 'system';
  },
  setTheme(mode: ThemeMode): void {
    localStorage.setItem(THEME_KEY, mode);
    document.documentElement.setAttribute('data-theme', resolveTheme(mode));
  },
  getJson<T>(key: string, fallback: T): T {
    try {
      const raw = localStorage.getItem(key);
      return raw ? (JSON.parse(raw) as T) : fallback;
    } catch { return fallback; }
  },
  setJson<T>(key: string, value: T): void {
    localStorage.setItem(key, JSON.stringify(value));
  },
  remove(key: string): void { localStorage.removeItem(key); },
};
