import { appStorage } from '../../../../core/storage/app_storage';

const NOTES_KEY = 'be_fe_jesus_notes';

export const feJesusLocalSource = {
  getNotes(): Record<string, string> {
    return appStorage.getJson<Record<string, string>>(NOTES_KEY, {});
  },
  saveNote(key: string, text: string): Record<string, string> {
    const next = { ...this.getNotes(), [key]: text };
    appStorage.setJson(NOTES_KEY, next);
    return next;
  },
};
