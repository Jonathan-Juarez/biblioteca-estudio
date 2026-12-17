import { DEFAULT_JA_ORDER } from '../../../ja_ideals/domain/entities/JaIdeal';
import { isAccentPreset } from '../../../settings/domain/entities/AppSettings';

export const BACKUP_NAMESPACES = [
  'lesson_notes',
  'fe_jesus_notes',
  'highlights',
  'themes',
  'studied_chapters',
  'material_custom',
  'material_categories',
  'reading_positions',
  'ja_ideals_prefs',
  'hymn_video_overrides',
  'settings',
] as const;

export type BackupNamespace = typeof BACKUP_NAMESPACES[number];

export interface BackupRecord {
  id: string;
  value: unknown;
  updatedAt: number;
  deletedAt?: number;
}

export interface LocalBackup {
  format: 'biblioteca-estudio-backup';
  version: 1;
  exportedAt: number;
  records: Record<BackupNamespace, BackupRecord[]>;
}

const isObject = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null && !Array.isArray(value);

export function isValidBackupRecord(namespace: BackupNamespace, record: BackupRecord): boolean {
  if (!record.id || record.id.length > 300 || !Number.isFinite(record.updatedAt) || record.updatedAt < 0) return false;
  if (record.deletedAt !== undefined && (!Number.isFinite(record.deletedAt) || record.deletedAt < 0)) return false;
  if (namespace === 'lesson_notes' || namespace === 'fe_jesus_notes') return typeof record.value === 'string';
  if (namespace === 'studied_chapters') return record.value === true;
  if (namespace === 'reading_positions') {
    if (!isObject(record.value)) return false;
    if (record.id === 'bible') {
      return typeof record.value.bookFileName === 'string'
        && record.value.bookFileName.length > 0
        && typeof record.value.chapter === 'number'
        && Number.isInteger(record.value.chapter)
        && record.value.chapter > 0;
    }
    if (record.id === 'material_apoyo') {
      return typeof record.value.category === 'string'
        && record.value.category.length > 0
        && typeof record.value.itemId === 'string'
        && record.value.itemId.length > 0;
    }
    if (record.id === 'fe_jesus') {
      return typeof record.value.section === 'string'
        && ['basico', 'avanzado', 'jovenes'].includes(record.value.section)
        && typeof record.value.lessonId === 'number'
        && Number.isInteger(record.value.lessonId)
        && record.value.lessonId > 0;
    }
    return false;
  }
  if (namespace === 'ja_ideals_prefs') {
    if (record.id !== 'prefs' || !isObject(record.value)) return false;
    const { division, order, selectedIds } = record.value;
    if (division !== 'dia' && division !== 'dsa') return false;
    if (!Array.isArray(order) || !order.every((id) => typeof id === 'string' && (DEFAULT_JA_ORDER as readonly string[]).includes(id))) return false;
    if (!Array.isArray(selectedIds) || !selectedIds.every((id) => typeof id === 'string' && (DEFAULT_JA_ORDER as readonly string[]).includes(id))) return false;
    return true;
  }
  if (namespace === 'hymn_video_overrides') return /^\d+$/.test(record.id) && typeof record.value === 'string' && /^[\w-]{11}$/.test(record.value);
  if (namespace === 'highlights') {
    return isObject(record.value)
      && record.value.key === record.id
      && (record.value.color === undefined || typeof record.value.color === 'string')
      && (record.value.note === undefined || typeof record.value.note === 'string');
  }
  if (namespace === 'themes') {
    return isObject(record.value)
      && record.value.id === record.id
      && typeof record.value.name === 'string'
      && Array.isArray(record.value.refs)
      && record.value.refs.every((ref) => typeof ref === 'string')
      && typeof record.value.notes === 'string';
  }
  if (namespace === 'material_custom') {
    return isObject(record.value)
      && record.value.id === record.id
      && typeof record.value.category === 'string'
      && typeof record.value.title === 'string'
      && typeof record.value.content === 'string';
  }
  if (namespace === 'material_categories') {
    return isObject(record.value)
      && record.value.id === record.id
      && typeof record.value.label === 'string'
      && typeof record.value.updatedAt === 'number'
      && (record.value.deletedAt === undefined || typeof record.value.deletedAt === 'number');
  }
  if (namespace === 'settings') {
    if (record.id !== 'preferences' || !isObject(record.value)) return false;
    return Object.entries(record.value).every(([key, setting]) => {
      if (!['theme', 'accentPreset', 'fontSize', 'bibleVersion', 'ttsRate', 'ttsVoice', 'projectorBg', 'projectorScreen'].includes(key)) return false;
      if (key === 'theme') return setting === 'system' || setting === 'light' || setting === 'dark';
      if (key === 'accentPreset') return isAccentPreset(setting);
      if (key === 'fontSize') return typeof setting === 'number' && Number.isFinite(setting) && setting >= 16 && setting <= 60;
      if (key === 'ttsRate') return typeof setting === 'number' && Number.isFinite(setting) && setting >= 0.5 && setting <= 2;
      if (key === 'bibleVersion' || key === 'ttsVoice' || key === 'projectorBg') return typeof setting === 'string';
      return setting === 'primary' || setting === 'secondary';
    });
  }
  return false;
}
