// Índice local de audios del Himnario mediante File System Access API e IndexedDB
export type HymnAudioMode = 'cantado' | 'instrumental';
export interface LocalHymnAudioEntry {
  cantado?: FileSystemFileHandle;
  instrumental?: FileSystemFileHandle;
  slides?: FileSystemFileHandle[];
}
export interface LocalAudioState {
  supported: boolean;
  status: 'idle' | 'needs-permission' | 'ready';
  folders: string[];
  count: number;
}

type PermissionHandle = FileSystemDirectoryHandle & {
  queryPermission?: (descriptor: { mode: 'read' }) => Promise<PermissionState>;
  requestPermission?: (descriptor: { mode: 'read' }) => Promise<PermissionState>;
  entries: () => AsyncIterableIterator<[string, FileSystemHandle]>;
};
type DirectoryPickerWindow = Window & {
  showDirectoryPicker?: (options?: { mode?: 'read' }) => Promise<FileSystemDirectoryHandle>;
};

const DB_NAME = 'be-hymn-folder-db';
const STORE_NAME = 'handles';
const LEGACY_KEY = 'hymn-audio-dir';
const HANDLES_KEY = 'hymn-audio-dirs';
const AUDIO_EXT_RE = /\.(mp3|m4a|ogg|wav)$/i;
const IMAGE_EXT_RE = /\.(jpe?g|png|webp|avif)$/i;
const HYMN_NUM_RE = /^\s*0*(\d{1,3})\b/;

const normalizeName = (s: string) => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().trim();
const isSupported = () => typeof window !== 'undefined' && typeof (window as DirectoryPickerWindow).showDirectoryPicker === 'function';

let cachedHandles: PermissionHandle[] = [];
let audioIndex = new Map<number, LocalHymnAudioEntry>();

function openDb(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const req = indexedDB.open(DB_NAME, 1);
    req.onupgradeneeded = () => { if (!req.result.objectStoreNames.contains(STORE_NAME)) req.result.createObjectStore(STORE_NAME); };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

async function readHandles(): Promise<PermissionHandle[]> {
  try {
    const db = await openDb();
    return await new Promise((resolve) => {
      const tx = db.transaction(STORE_NAME, 'readonly');
      const store = tx.objectStore(STORE_NAME);
      const req = store.get(HANDLES_KEY);
      req.onsuccess = () => {
        if (Array.isArray(req.result)) { resolve(req.result as PermissionHandle[]); return; }
        const legacy = store.get(LEGACY_KEY);
        legacy.onsuccess = () => resolve(legacy.result ? [legacy.result as PermissionHandle] : []);
        legacy.onerror = () => resolve([]);
      };
      req.onerror = () => resolve([]);
    });
  } catch { return []; }
}

async function writeHandles(handles: FileSystemDirectoryHandle[]): Promise<void> {
  try {
    const db = await openDb();
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readwrite');
      const store = tx.objectStore(STORE_NAME);
      store.delete(LEGACY_KEY);
      if (handles.length > 0) store.put(handles, HANDLES_KEY);
      else store.delete(HANDLES_KEY);
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
  } catch { /* Sin IndexedDB disponible el índice solo vive en memoria */ }
}

async function indexFolderFiles(dir: PermissionHandle, mode: HymnAudioMode, target: Map<number, LocalHymnAudioEntry>): Promise<void> {
  for await (const [name, handle] of dir.entries()) {
    if (handle.kind !== 'file' || !AUDIO_EXT_RE.test(name)) continue;
    const match = HYMN_NUM_RE.exec(name);
    if (!match) continue;
    const num = Number(match[1]);
    if (!num || num > 700) continue;
    const current = target.get(num) ?? {};
    if (!current[mode]) current[mode] = handle as FileSystemFileHandle;
    target.set(num, current);
  }
}

async function indexSlideFolders(letraDir: PermissionHandle, target: Map<number, LocalHymnAudioEntry>): Promise<void> {
  for await (const [dirName, handle] of letraDir.entries()) {
    if (handle.kind !== 'directory') continue;
    const match = HYMN_NUM_RE.exec(dirName);
    if (!match) continue;
    const num = Number(match[1]);
    if (!num || num > 700) continue;
    const files: Array<{ name: string; handle: FileSystemFileHandle }> = [];
    for await (const [fileName, fileHandle] of (handle as PermissionHandle).entries()) {
      if (fileHandle.kind === 'file' && IMAGE_EXT_RE.test(fileName)) {
        files.push({ name: fileName, handle: fileHandle as FileSystemFileHandle });
      }
    }
    if (files.length === 0) continue;
    files.sort((a, b) => a.name.localeCompare(b.name, undefined, { numeric: true }));
    const current = target.get(num) ?? {};
    current.slides = files.map((f) => f.handle);
    target.set(num, current);
  }
}

async function scanRoot(root: PermissionHandle, target: Map<number, LocalHymnAudioEntry>): Promise<void> {
  let audioRoot = root;
  let letraDir: PermissionHandle | null = null;
  for await (const [name, handle] of root.entries()) {
    if (handle.kind !== 'directory') continue;
    const norm = normalizeName(name);
    if (norm === 'musica') audioRoot = handle as PermissionHandle;
    else if (norm === 'letra' || norm === 'letras') letraDir = handle as PermissionHandle;
  }

  if (letraDir) await indexSlideFolders(letraDir, target);
  else if (normalizeName(root.name).includes('letra')) await indexSlideFolders(root, target);

  let cantadoDir: PermissionHandle | null = null;
  let instrumentalDir: PermissionHandle | null = null;
  for await (const [name, handle] of audioRoot.entries()) {
    if (handle.kind !== 'directory') continue;
    const norm = normalizeName(name);
    if (norm === 'cantado' || norm === 'con voz' || norm === 'voces') cantadoDir = handle as PermissionHandle;
    else if (norm === 'instrumental' || norm === 'pista' || norm === 'pistas' || norm === 'sin voz' || norm === 'karaoke') instrumentalDir = handle as PermissionHandle;
  }

  if (cantadoDir || instrumentalDir) {
    if (cantadoDir) await indexFolderFiles(cantadoDir, 'cantado', target);
    if (instrumentalDir) await indexFolderFiles(instrumentalDir, 'instrumental', target);
    return;
  }
  const dirName = normalizeName(audioRoot.name);
  const inferredMode: HymnAudioMode = dirName.includes('instrumental') || dirName.includes('pista') || dirName.includes('sin voz') || dirName.includes('karaoke') ? 'instrumental' : 'cantado';
  await indexFolderFiles(audioRoot, inferredMode, target);
}

async function rebuildIndex(handles: PermissionHandle[]): Promise<Map<number, LocalHymnAudioEntry>> {
  const next = new Map<number, LocalHymnAudioEntry>();
  for (const handle of handles) await scanRoot(handle, next);
  return next;
}

const buildState = (status: LocalAudioState['status']): LocalAudioState => ({
  supported: isSupported(),
  status,
  folders: cachedHandles.map((h) => h.name),
  count: audioIndex.size,
});

export const hymnLocalAudioSource = {
  isSupported,

  async loadSaved(): Promise<LocalAudioState> {
    if (!isSupported()) return buildState('idle');
    const handles = await readHandles();
    if (handles.length === 0) return buildState('idle');
    cachedHandles = handles;
    const granted: PermissionHandle[] = [];
    for (const h of handles) {
      const perm = (await h.queryPermission?.({ mode: 'read' })) ?? 'prompt';
      if (perm === 'granted') granted.push(h);
    }
    if (granted.length === 0) return buildState('needs-permission');
    audioIndex = await rebuildIndex(granted);
    return buildState('ready');
  },

  async addFolder(): Promise<LocalAudioState | null> {
    const picker = (window as DirectoryPickerWindow).showDirectoryPicker;
    if (!picker) return null;
    let handle: PermissionHandle;
    try { handle = (await picker({ mode: 'read' })) as PermissionHandle; }
    catch (err) {
      if (err instanceof DOMException && err.name === 'AbortError') return null;
      throw new Error('No se pudo abrir la carpeta seleccionada.', { cause: err });
    }
    const addedIndex = new Map<number, LocalHymnAudioEntry>();
    await scanRoot(handle, addedIndex);
    if (addedIndex.size === 0) throw new Error('No se encontraron audios ni diapositivas numeradas (ej. 001 - Título) en esa carpeta.');
    const nextHandles = [...cachedHandles.filter((h) => h.name !== handle.name), handle];
    cachedHandles = nextHandles;
    audioIndex = await rebuildIndex(nextHandles);
    await writeHandles(nextHandles);
    return buildState('ready');
  },

  async requestPermission(): Promise<LocalAudioState> {
    if (cachedHandles.length === 0) return buildState('idle');
    const granted: PermissionHandle[] = [];
    for (const h of cachedHandles) {
      const perm = (await h.requestPermission?.({ mode: 'read' })) ?? 'denied';
      if (perm === 'granted') granted.push(h);
    }
    if (granted.length === 0) return buildState('needs-permission');
    audioIndex = await rebuildIndex(granted);
    return buildState('ready');
  },

  async removeFolder(name: string): Promise<LocalAudioState> {
    const nextHandles = cachedHandles.filter((h) => h.name !== name);
    cachedHandles = nextHandles;
    await writeHandles(nextHandles);
    if (nextHandles.length === 0) {
      audioIndex = new Map();
      return buildState('idle');
    }
    const granted: PermissionHandle[] = [];
    for (const h of nextHandles) {
      const perm = (await h.queryPermission?.({ mode: 'read' })) ?? 'prompt';
      if (perm === 'granted') granted.push(h);
    }
    audioIndex = granted.length > 0 ? await rebuildIndex(granted) : new Map();
    return buildState(granted.length > 0 ? 'ready' : 'needs-permission');
  },

  async clearFolders(): Promise<LocalAudioState> {
    cachedHandles = [];
    audioIndex = new Map();
    await writeHandles([]);
    return buildState('idle');
  },

  getEntry(hymnNum: number): LocalHymnAudioEntry | null {
    return audioIndex.get(hymnNum) ?? null;
  },
};
