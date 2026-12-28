import { httpGetJson } from '../../../../core/network/http_client';
import { appStorage, isJsonObject } from '../../../../core/storage/app_storage';
import { DEFAULT_JA_ORDER, DEFAULT_JA_SELECTED, type JaCategoryId, type JaDivision, type JaIdealGroup, type JaIdealsPrefs, type JaVideoPref } from '../../domain/entities/JaIdeal';

const PREFS_KEY = 'be_ja_ideals_prefs';

const DEFAULT_PREFS: JaIdealsPrefs = {
  division: 'dia',
  order: DEFAULT_JA_ORDER,
  selectedIds: DEFAULT_JA_SELECTED,
  videos: {},
};

const normalizeOrder = (raw: unknown): JaCategoryId[] => {
  const valid = Array.isArray(raw)
    ? raw.filter((id): id is JaCategoryId => typeof id === 'string' && (DEFAULT_JA_ORDER as readonly string[]).includes(id))
    : [];
  return Array.from(new Set([...valid, ...DEFAULT_JA_ORDER]));
};

// Fuente local/estática para ideales JA y configuración de proyección
export const jaIdealsSource = {
  getGroups(): Promise<JaIdealGroup[]> {
    return httpGetJson<JaIdealGroup[]>('/data/ja_ideals.json');
  },
  getPrefs(): JaIdealsPrefs {
    const raw = appStorage.getJson<unknown>(PREFS_KEY, null);
    if (!isJsonObject(raw)) return DEFAULT_PREFS;
    const division: JaDivision = raw.division === 'dsa' ? 'dsa' : 'dia';
    const order = normalizeOrder(raw.order);
    const selectedIds = Array.isArray(raw.selectedIds)
      ? raw.selectedIds.filter((id): id is JaCategoryId => typeof id === 'string' && (DEFAULT_JA_ORDER as readonly string[]).includes(id))
      : order;
    const videos: Partial<Record<JaCategoryId, JaVideoPref>> = {};
    if (isJsonObject(raw.videos)) {
      for (const id of DEFAULT_JA_ORDER) {
        const entry = raw.videos[id];
        if (isJsonObject(entry) && typeof entry.enabled === 'boolean' && typeof entry.videoId === 'string') {
          videos[id] = {
            enabled: entry.enabled,
            videoId: entry.videoId,
            trackVideoId: typeof entry.trackVideoId === 'string' ? entry.trackVideoId : '',
            mode: entry.mode === 'pista' ? 'pista' : 'cantado',
          };
        }
      }
    }
    return { division, order, selectedIds, videos };
  },
  savePrefs(prefs: JaIdealsPrefs): JaIdealsPrefs {
    appStorage.setJson(PREFS_KEY, prefs);
    return prefs;
  },
};
