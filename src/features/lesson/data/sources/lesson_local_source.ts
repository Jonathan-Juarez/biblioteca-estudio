import { appStorage } from '../../../../core/storage/app_storage';

const NOTES_KEY = 'be_lesson_notes';

export const lessonLocalSource = {
  getNotes(): Record<string, string> {
    return appStorage.getJson<Record<string, string>>(NOTES_KEY, {});
  },
  saveNote(noteKey: string, text: string): Record<string, string> {
    const next = { ...this.getNotes(), [noteKey]: text };
    appStorage.setJson(NOTES_KEY, next);
    return next;
  },
};
