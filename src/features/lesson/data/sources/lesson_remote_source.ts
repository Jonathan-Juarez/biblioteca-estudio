import { httpGetJson } from '../../../../core/network/http_client';
import type { LessonDayContent, LessonDaySummary, LessonSummary, Quarterly } from '../../domain/entities/Lesson';

const BASE_URL = 'https://sabbath-school.adventech.io/api/v2/es';

interface RawQuarterly { id: string; title: string; description: string; human_date: string; cover?: string; quarterly_group?: { name?: string; order?: number } }
interface RawLesson { id: string; title: string; start_date: string; end_date: string; cover?: string }
interface RawDay { id: string; title: string; date: string }
interface RawDayRead { id: string; title: string; date: string; content: string }

// Fuente remota de Escuela Sabática (Adventech API v2)
export const lessonRemoteSource = {
  async fetchQuarterlies(): Promise<Quarterly[]> {
    const raw = await httpGetJson<RawQuarterly[]>(`${BASE_URL}/quarterlies/index.json`);
    return raw.map((q) => ({ id: q.id, title: q.title, description: q.description, humanDate: q.human_date, cover: q.cover, groupName: q.quarterly_group?.name, groupOrder: q.quarterly_group?.order }));
  },
  async fetchLessons(quarterlyId: string): Promise<LessonSummary[]> {
    const raw = await httpGetJson<{ lessons: RawLesson[] }>(`${BASE_URL}/quarterlies/${quarterlyId}/index.json`);
    return raw.lessons.map((l) => ({ id: l.id, title: l.title, startDate: l.start_date, endDate: l.end_date, cover: l.cover }));
  },
  async fetchDays(quarterlyId: string, lessonId: string): Promise<LessonDaySummary[]> {
    const raw = await httpGetJson<{ days: RawDay[] }>(`${BASE_URL}/quarterlies/${quarterlyId}/lessons/${lessonId}/index.json`);
    return raw.days.map((d) => ({ id: d.id, title: d.title, date: d.date }));
  },
  async fetchDayContent(quarterlyId: string, lessonId: string, dayId: string): Promise<LessonDayContent> {
    const raw = await httpGetJson<RawDayRead>(`${BASE_URL}/quarterlies/${quarterlyId}/lessons/${lessonId}/days/${dayId}/read/index.json`);
    return { id: raw.id, title: raw.title, date: raw.date, content: raw.content };
  },
};
