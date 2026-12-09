// Servicio centralizado para persistencia local en navegador
export type ThemeMode = 'light' | 'dark';

const THEME_KEY = 'pref_theme';

export const appStorage = {
  getTheme(): ThemeMode {
    const saved = localStorage.getItem(THEME_KEY);
    if (saved === 'light' || saved === 'dark') return saved;
    return window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
  },
  setTheme(mode: ThemeMode): void {
    localStorage.setItem(THEME_KEY, mode);
    document.documentElement.setAttribute('data-theme', mode);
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
