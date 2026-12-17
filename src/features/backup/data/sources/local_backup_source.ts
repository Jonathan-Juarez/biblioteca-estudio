import { appStorage, STUDY_POSITIONS_KEY } from '../../../../core/storage/app_storage';
import { isAccentPreset } from '../../../settings/domain/entities/AppSettings';
import { BACKUP_NAMESPACES, isValidBackupRecord, type BackupNamespace, type BackupRecord, type LocalBackup } from '../../domain/entities/LocalBackup';

export { BACKUP_NAMESPACES };
export type { BackupNamespace, BackupRecord, LocalBackup };

const METADATA_KEY = 'be_sync_records';
const BACKUP_SETTING_KEYS = [
  'theme',
  'accentPreset',
  'fontSize',
  'bibleVersion',
  'ttsRate',
  'ttsVoice',
  'projectorBg',
  'projectorScreen',
] as const;

type BackupMetadata = Partial<Record<BackupNamespace, BackupRecord[]>>;
export const MAX_BACKUP_SIZE_BYTES = 10 * 1024 * 1024;
type LocalDataAdapter = {
  read(): BackupRecord[];
  write(records: BackupRecord[]): void;
};

const isObject = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null && !Array.isArray(value);

function readObject(key: string): Record<string, unknown> {
  const value = appStorage.getJson<unknown>(key, {});
  return isObject(value) ? value : {};
}

function readArray(key: string): unknown[] {
  const value = appStorage.getJson<unknown>(key, []);
  return Array.isArray(value) ? value : [];
}

function recordsFromMap(key: string): BackupRecord[] {
  return Object.entries(readObject(key)).map(([id, value]) => ({ id, value, updatedAt: 0 }));
}

function objectMapAdapter(storageKey: string): LocalDataAdapter {
  return {
    read: () => recordsFromMap(storageKey),
    write(records) {
      const next = Object.fromEntries(
        records.filter((record) => !record.deletedAt).map((record) => [record.id, record.value]),
      );
      appStorage.setJson(storageKey, next);
    },
  };
}

function arrayAdapter(storageKey: string): LocalDataAdapter {
  return {
    read: () => readArray(storageKey).flatMap((value) => {
      if (!isObject(value) || (typeof value.id !== 'string' && typeof value.id !== 'number')) return [];
      return [{
        id: String(value.id),
        value,
        updatedAt: typeof value.updatedAt === 'number' ? value.updatedAt : 0,
        ...(typeof value.deletedAt === 'number' ? { deletedAt: value.deletedAt } : {}),
      }];
    }),
    write(records) {
      const values = records
        .filter((record) => !record.deletedAt)
        .flatMap((record) => isObject(record.value) ? [record.value] : []);
      appStorage.setJson(storageKey, values);
    },
  };
}

function studiedChaptersAdapter(): LocalDataAdapter {
  return {
    read: () => readArray('be_studied_chapters')
      .filter((value): value is string => typeof value === 'string')
      .map((id) => ({ id, value: true, updatedAt: 0 })),
    write(records) {
      appStorage.setJson('be_studied_chapters', records.filter((record) => !record.deletedAt).map((record) => record.id));
    },
  };
}

function settingsAdapter(): LocalDataAdapter {
  return {
    read() {
      const saved = readObject('be_settings');
      const value = Object.fromEntries(BACKUP_SETTING_KEYS.flatMap((key) => (
        Object.prototype.hasOwnProperty.call(saved, key) ? [[key, saved[key]]] : []
      )));
      return [{ id: 'preferences', value, updatedAt: 0 }];
    },
    write(records) {
      const preferences = records.find((record) => record.id === 'preferences' && !record.deletedAt);
      if (!preferences || !isObject(preferences.value)) return;
      const current = readObject('be_settings');
      const merged = { ...current };
      for (const key of BACKUP_SETTING_KEYS) {
        if (Object.prototype.hasOwnProperty.call(preferences.value, key)) merged[key] = preferences.value[key];
      }
      appStorage.setJson('be_settings', merged);
      const theme = merged.theme;
      if (theme === 'system' || theme === 'light' || theme === 'dark') appStorage.setTheme(theme);
      if (isAccentPreset(merged.accentPreset)) document.documentElement.setAttribute('data-accent', merged.accentPreset);
      if (typeof merged.fontSize === 'number' && Number.isFinite(merged.fontSize)) {
        document.documentElement.style.setProperty('--reader-font-size', `${merged.fontSize}px`);
      }
    },
  };
}

function jaIdealsPrefsAdapter(): LocalDataAdapter {
  return {
    read() {
      const value = readObject('be_ja_ideals_prefs');
      return Object.keys(value).length > 0 ? [{ id: 'prefs', value, updatedAt: 0 }] : [];
    },
    write(records) {
      const prefs = records.find((record) => record.id === 'prefs' && !record.deletedAt);
      if (prefs && isObject(prefs.value)) appStorage.setJson('be_ja_ideals_prefs', prefs.value);
    },
  };
}

const adapters: Record<BackupNamespace, LocalDataAdapter> = {
  lesson_notes: objectMapAdapter('be_lesson_notes'),
  fe_jesus_notes: objectMapAdapter('be_fe_jesus_notes'),
  highlights: objectMapAdapter('be_highlights'),
  themes: arrayAdapter('be_themes'),
  studied_chapters: studiedChaptersAdapter(),
  material_custom: arrayAdapter('be_material_custom'),
  material_categories: arrayAdapter('be_material_categories'),
  reading_positions: objectMapAdapter(STUDY_POSITIONS_KEY),
  ja_ideals_prefs: jaIdealsPrefsAdapter(),
  hymn_video_overrides: objectMapAdapter('be_hymn_video_overrides'),
  settings: settingsAdapter(),
};

const listeners = new Set<(namespace: BackupNamespace) => void>();

function notify(namespace: BackupNamespace): void {
  for (const listener of listeners) listener(namespace);
}

function getMetadata(): BackupMetadata {
  const value = appStorage.getJson<unknown>(METADATA_KEY, {});
  return isObject(value) ? value as BackupMetadata : {};
}

function sameValue(left: unknown, right: unknown): boolean {
  return JSON.stringify(left) === JSON.stringify(right);
}

function valueTimestamp(record: BackupRecord): number {
  if (record.updatedAt > 0) return record.updatedAt;
  return isObject(record.value) && typeof record.value.updatedAt === 'number'
    ? record.value.updatedAt
    : 0;
}

function captureNamespace(namespace: BackupNamespace, seedLegacy: boolean): BackupRecord[] {
  const metadata = getMetadata();
  const previous = metadata[namespace] ?? [];
  const previousById = new Map(previous.map((record) => [record.id, record]));
  const current = adapters[namespace].read();
  const currentIds = new Set(current.map((record) => record.id));
  const now = Date.now();

  const next = current.map((record) => {
    const old = previousById.get(record.id);
    if (record.deletedAt) {
      return { ...record, updatedAt: Math.max(valueTimestamp(record), record.deletedAt) };
    }
    if (old && !old.deletedAt && sameValue(old.value, record.value)) return old;
    const updatedAt = record.updatedAt > 0
      ? record.updatedAt
      : old || !seedLegacy
        ? now
        : valueTimestamp(record);
    return { ...record, updatedAt };
  });

  for (const record of previous) {
    if (currentIds.has(record.id) || record.deletedAt) continue;
    next.push({ ...record, updatedAt: now, deletedAt: now });
  }

  const previousSnapshot = JSON.stringify(previous);
  const nextSnapshot = JSON.stringify(next);
  if (previousSnapshot !== nextSnapshot) {
    metadata[namespace] = next;
    appStorage.setJson(METADATA_KEY, metadata);
  }
  return next;
}

function parseBackup(value: unknown): LocalBackup {
  if (!isObject(value) || value.format !== 'biblioteca-estudio-backup' || value.version !== 1 || !isObject(value.records)) {
    throw new Error('El archivo no es un respaldo compatible de Biblioteca de Estudio.');
  }
  if (new TextEncoder().encode(JSON.stringify(value)).length > MAX_BACKUP_SIZE_BYTES) {
    throw new Error('El respaldo supera el tamaño máximo permitido de 10 MB.');
  }

  const records = {} as Record<BackupNamespace, BackupRecord[]>;
  for (const namespace of BACKUP_NAMESPACES) {
    const rawRecords = value.records[namespace];
    if (rawRecords === undefined) {
      records[namespace] = [];
      continue;
    }
    if (!Array.isArray(rawRecords)) throw new Error(`El respaldo contiene datos inválidos en ${namespace}.`);
    records[namespace] = rawRecords.flatMap((record) => {
      if (
        !isObject(record)
        || typeof record.id !== 'string'
        || !record.id
        || typeof record.updatedAt !== 'number'
        || !Number.isFinite(record.updatedAt)
        || !Object.prototype.hasOwnProperty.call(record, 'value')
        || (record.deletedAt !== undefined && (typeof record.deletedAt !== 'number' || !Number.isFinite(record.deletedAt)))
      ) {
        throw new Error(`El respaldo contiene un registro inválido en ${namespace}.`);
      }
      const recordValue = namespace === 'settings' && isObject(record.value)
        ? Object.fromEntries(Object.entries(record.value).filter(([key]) => key !== 'geminiApiKey'))
        : record.value;
      if (
        namespace === 'settings'
        && isObject(record.value)
        && Object.prototype.hasOwnProperty.call(record.value, 'geminiApiKey')
        && isObject(recordValue)
        && Object.keys(recordValue).length === 0
      ) return [];
      const parsedRecord: BackupRecord = {
        id: record.id,
        value: recordValue,
        updatedAt: record.updatedAt,
        ...(typeof record.deletedAt === 'number' ? { deletedAt: record.deletedAt } : {}),
      };
      if (!isValidBackupRecord(namespace, parsedRecord)) {
        throw new Error(`El respaldo contiene datos incompatibles en ${namespace}.`);
      }
      return [parsedRecord];
    });
  }

  return {
    format: 'biblioteca-estudio-backup',
    version: 1,
    exportedAt: typeof value.exportedAt === 'number' ? value.exportedAt : 0,
    records,
  };
};

export const localBackupBus = {
  subscribe(listener: (namespace: BackupNamespace) => void): () => void {
    listeners.add(listener);
    return () => listeners.delete(listener);
  },
};

export const localBackupSource = {
  previewBackup(input: unknown): LocalBackup {
    return parseBackup(input);
  },
  captureAll(): void {
    for (const namespace of BACKUP_NAMESPACES) captureNamespace(namespace, true);
  },
  exportBackup(): LocalBackup {
    this.captureAll();
    const metadata = getMetadata();
    const backup: LocalBackup = {
      format: 'biblioteca-estudio-backup',
      version: 1,
      exportedAt: Date.now(),
      records: Object.fromEntries(
        BACKUP_NAMESPACES.map((namespace) => [namespace, metadata[namespace] ?? []]),
      ) as Record<BackupNamespace, BackupRecord[]>,
    };
    if (new TextEncoder().encode(JSON.stringify(backup)).length > MAX_BACKUP_SIZE_BYTES) {
      throw new Error('El respaldo supera el tamaño máximo permitido de 10 MB.');
    }
    return backup;
  },
  mergeBackup(input: unknown): number {
    return this.applyBackup(input, 'merge');
  },
  replaceBackup(input: unknown): number {
    return this.applyBackup(input, 'replace');
  },
  applyBackup(input: unknown, strategy: 'merge' | 'replace'): number {
    const backup = parseBackup(input);
    this.captureAll();
    const previousMetadata = getMetadata();
    const metadata = JSON.parse(JSON.stringify(previousMetadata)) as BackupMetadata;
    const previousRecords = new Map(
      BACKUP_NAMESPACES.map((namespace) => [namespace, adapters[namespace].read()]),
    );
    const changedNamespaces: BackupNamespace[] = [];
    let mergedCount = 0;

    try {
      for (const namespace of BACKUP_NAMESPACES) {
        const mergedById = new Map(
          (strategy === 'merge' ? metadata[namespace] ?? [] : []).map((record) => [record.id, record]),
        );
        for (const incoming of backup.records[namespace]) {
          const existing = mergedById.get(incoming.id);
          if (strategy === 'replace' || !existing || incoming.updatedAt > existing.updatedAt) mergedById.set(incoming.id, incoming);
        }
        const merged = [...mergedById.values()];
        metadata[namespace] = merged;
        changedNamespaces.push(namespace);
        adapters[namespace].write(merged);
        mergedCount += merged.length;
      }
      appStorage.setJson(METADATA_KEY, metadata);
    } catch (error) {
      const rollbackFailures: string[] = [];
      for (const namespace of changedNamespaces.reverse()) {
        try {
          adapters[namespace].write(previousRecords.get(namespace) ?? []);
        } catch (rollbackError) {
          rollbackFailures.push(rollbackError instanceof Error ? rollbackError.message : String(rollbackError));
        }
      }
      try {
        appStorage.setJson(METADATA_KEY, previousMetadata);
      } catch (rollbackError) {
        rollbackFailures.push(rollbackError instanceof Error ? rollbackError.message : String(rollbackError));
      }
      if (rollbackFailures.length > 0) {
        throw new Error(
          `Falló la fusión y no se pudieron restaurar todos los datos: ${rollbackFailures.join('; ')}`,
          { cause: error },
        );
      }
      throw error;
    }

    for (const namespace of changedNamespaces) notify(namespace);
    return mergedCount;
  },
};
