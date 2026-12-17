import { httpGetJson } from '../../../../core/network/http_client';
import { appStorage, isJsonObject, STUDY_POSITIONS_KEY } from '../../../../core/storage/app_storage';

export interface FeJesusQuestion { id: number; q: string; ref: string; }
export interface FeJesusAction { text: string; ref: string; }
export interface FeJesusLesson { id: number; title: string; intro: string; section: string; questions: FeJesusQuestion[]; }
export interface FeJesusSupplement { id: number; sourceLesson: number; actions: FeJesusAction[]; resolution: string; study: string; }
export interface FeJesusPosition { section: string; lessonId: number; }

const NOTES_KEY = 'be_fe_jesus_notes';

export const feJesusLocalSource = {
  getLessons(): Promise<FeJesusLesson[]> {
    return httpGetJson<FeJesusLesson[]>('/data/fe_jesus.json');
  },
  getSupplements(): Promise<FeJesusSupplement[]> {
    return httpGetJson<FeJesusSupplement[]>('/data/fe_jesus_supplement.json');
  },
  getNotes(): Record<string, string> {
    return appStorage.getJson<Record<string, string>>(NOTES_KEY, {});
  },
  saveNote(key: string, text: string): Record<string, string> {
    const next = { ...this.getNotes(), [key]: text };
    appStorage.setJson(NOTES_KEY, next);
    return next;
  },
  getPosition(): FeJesusPosition | null {
    const position = appStorage.getJson<Record<string, unknown>>(STUDY_POSITIONS_KEY, {}).fe_jesus;
    return isJsonObject(position)
      && typeof position.section === 'string'
      && ['basico', 'avanzado', 'jovenes'].includes(position.section)
      && typeof position.lessonId === 'number' && Number.isInteger(position.lessonId) && position.lessonId > 0
      ? { section: position.section, lessonId: position.lessonId }
      : null;
  },
  savePosition(position: FeJesusPosition): void {
    const positions = appStorage.getJson<Record<string, unknown>>(STUDY_POSITIONS_KEY, {});
    appStorage.setJson(STUDY_POSITIONS_KEY, { ...positions, fe_jesus: position });
  },
};
