import { httpGetJson } from '../../../../core/network/http_client';
import { appStorage } from '../../../../core/storage/app_storage';

export interface FeJesusQuestion { id: number; q: string; ref: string; }
export interface FeJesusLesson { id: number; title: string; intro: string; section: string; questions: FeJesusQuestion[]; }

const NOTES_KEY = 'be_fe_jesus_notes';

export const feJesusLocalSource = {
  getLessons(): Promise<FeJesusLesson[]> {
    return httpGetJson<FeJesusLesson[]>('/data/fe_jesus.json');
  },
  getNotes(): Record<string, string> {
    return appStorage.getJson<Record<string, string>>(NOTES_KEY, {});
  },
  saveNote(key: string, text: string): Record<string, string> {
    const next = { ...this.getNotes(), [key]: text };
    appStorage.setJson(NOTES_KEY, next);
    return next;
  },
};
