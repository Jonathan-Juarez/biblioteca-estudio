// Servicio centralizado para persistencia local aislada por cuenta (uid)
export type ThemeMode = 'system' | 'light' | 'dark';

const THEME_KEY = 'pref_theme';
const ACTIVE_UID_KEY = 'be_active_uid';
export const STUDY_POSITIONS_KEY = 'be_study_positions';
export const STUDY_DATA_CHANGED_EVENT = 'be-study-data-changed';

// Llaves ligadas al dispositivo (no se aíslan ni se suben a la nube)
const DEVICE_KEYS = new Set([
  ACTIVE_UID_KEY,
  'be_legal_accepted',
  'be_tour_seen',
  'be_projector_screen',
  'be_projector_state',
  'be_lesson_offline_ids',
  'be_dictionary_offline',
  'be_custom_bgs',
  'be_ai_history',
  'be_verse_hint_seen',
  'be_cloud_sync_meta',
  'be_hymn_local_prefs',
]);

let activeUid: string | null = (() => {
  try { return localStorage.getItem(ACTIVE_UID_KEY) || null; }
  catch { return null; }
})();

const isScopedStudyKey = (key: string): boolean => key.startsWith('be_') && !DEVICE_KEYS.has(key);
const resolveKey = (key: string): string => (activeUid && isScopedStudyKey(key) ? `u:${activeUid}:${key}` : key);

export const isJsonObject = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null && !Array.isArray(value);

const resolveTheme = (mode: ThemeMode): 'light' | 'dark' =>
  mode === 'system' ? (window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light') : mode;

export const appStorage = {
  getAccountScope(): string | null {
    return activeUid;
  },
  setAccountScope(uid: string | null): boolean {
    const normalized = uid?.trim() || null;
    if (normalized === activeUid) return false;
    activeUid = normalized;
    if (normalized) localStorage.setItem(ACTIVE_UID_KEY, normalized);
    else localStorage.removeItem(ACTIVE_UID_KEY);
    return true;
  },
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
      const raw = localStorage.getItem(resolveKey(key));
      return raw ? (JSON.parse(raw) as T) : fallback;
    } catch { return fallback; }
  },
  setJson<T>(key: string, value: T): void {
    localStorage.setItem(resolveKey(key), JSON.stringify(value));
    if (isScopedStudyKey(key) && key !== 'be_sync_records' && typeof window !== 'undefined') {
      window.dispatchEvent(new CustomEvent(STUDY_DATA_CHANGED_EVENT));
    }
  },
  remove(key: string): void { localStorage.removeItem(resolveKey(key)); },
};
