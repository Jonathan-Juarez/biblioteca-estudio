import { httpGetJson } from '../../../../core/network/http_client';
import { appStorage } from '../../../../core/storage/app_storage';
import type { LessonDayContent, LessonDaySummary, LessonSummary, Quarterly } from '../../domain/entities/Lesson';

const BASE_URL = 'https://sabbath-school.adventech.io/api/v2/es';
const LESSONS_CACHE = 'be-lessons-v1';
const OFFLINE_IDS_KEY = 'be_lesson_offline_ids';

interface RawQuarterly { id: string; title: string; description: string; human_date: string; cover?: string; quarterly_group?: { name?: string; order?: number } }
interface RawLesson { id: string; title: string; start_date: string; end_date: string; cover?: string }
interface RawDay { id: string; title: string; date: string }
interface RawDayRead { id: string; title: string; date: string; content: string }

async function fetchJsonCached<T>(url: string): Promise<T> {
  try {
    return await httpGetJson<T>(url);
  } catch (err) {
    if (typeof caches !== 'undefined') {
      const cache = await caches.open(LESSONS_CACHE);
      const cached = await cache.match(url);
      if (cached) return (await cached.json()) as T;
    }
    throw err;
  }
}

async function cacheUrl(cache: Cache, url: string): Promise<void> {
  const res = await fetch(url);
  if (res.ok) await cache.put(url, res);
}

// Fuente remota de Escuela Sabática (Adventech API v2) con descarga offline por trimestre
export const lessonRemoteSource = {
  getDownloadedQuarterlies(): string[] {
    return appStorage.getJson<string[]>(OFFLINE_IDS_KEY, []);
  },
  async downloadQuarterly(quarterlyId: string, onProgress?: (pct: number) => void): Promise<void> {
    if (typeof caches === 'undefined') throw new Error('Almacenamiento offline no disponible en este navegador.');
    const cache = await caches.open(LESSONS_CACHE);
    const lessonsUrl = `${BASE_URL}/quarterlies/${quarterlyId}/index.json`;
    const rawLessons = await httpGetJson<{ lessons: RawLesson[] }>(lessonsUrl);
    await cacheUrl(cache, lessonsUrl);

    const dayUrls: string[] = [];
    for (const lesson of rawLessons.lessons) {
      const daysUrl = `${BASE_URL}/quarterlies/${quarterlyId}/lessons/${lesson.id}/index.json`;
      const rawDays = await httpGetJson<{ days: RawDay[] }>(daysUrl);
      await cacheUrl(cache, daysUrl);
      for (const day of rawDays.days) {
        dayUrls.push(`${BASE_URL}/quarterlies/${quarterlyId}/lessons/${lesson.id}/days/${day.id}/read/index.json`);
      }
    }

    const total = Math.max(1, dayUrls.length);
    for (let i = 0; i < dayUrls.length; i += 5) {
      await Promise.all(dayUrls.slice(i, i + 5).map((url) => cacheUrl(cache, url).catch(() => undefined)));
      onProgress?.(Math.min(100, Math.round(((i + 5) / total) * 100)));
    }
    const next = Array.from(new Set([...this.getDownloadedQuarterlies(), quarterlyId]));
    appStorage.setJson(OFFLINE_IDS_KEY, next);
  },
  async removeQuarterly(quarterlyId: string): Promise<void> {
    if (typeof caches !== 'undefined') {
      const cache = await caches.open(LESSONS_CACHE);
      const keys = await cache.keys();
      const marker = `/quarterlies/${quarterlyId}/`;
      await Promise.all(keys.filter((req) => req.url.includes(marker)).map((req) => cache.delete(req)));
    }
    const next = this.getDownloadedQuarterlies().filter((id) => id !== quarterlyId);
    appStorage.setJson(OFFLINE_IDS_KEY, next);
  },
  async fetchQuarterlies(): Promise<Quarterly[]> {
    const raw = await fetchJsonCached<RawQuarterly[]>(`${BASE_URL}/quarterlies/index.json`);
    return raw.map((q) => ({ id: q.id, title: q.title, description: q.description, humanDate: q.human_date, cover: q.cover, groupName: q.quarterly_group?.name, groupOrder: q.quarterly_group?.order }));
  },
  async fetchLessons(quarterlyId: string): Promise<LessonSummary[]> {
    const raw = await fetchJsonCached<{ lessons: RawLesson[] }>(`${BASE_URL}/quarterlies/${quarterlyId}/index.json`);
    return raw.lessons.map((l) => ({ id: l.id, title: l.title, startDate: l.start_date, endDate: l.end_date, cover: l.cover }));
  },
  async fetchDays(quarterlyId: string, lessonId: string): Promise<LessonDaySummary[]> {
    const raw = await fetchJsonCached<{ days: RawDay[] }>(`${BASE_URL}/quarterlies/${quarterlyId}/lessons/${lessonId}/index.json`);
    return raw.days.map((d) => ({ id: d.id, title: d.title, date: d.date }));
  },
  async fetchDayContent(quarterlyId: string, lessonId: string, dayId: string): Promise<LessonDayContent> {
    const raw = await fetchJsonCached<RawDayRead>(`${BASE_URL}/quarterlies/${quarterlyId}/lessons/${lessonId}/days/${dayId}/read/index.json`);
    return { id: raw.id, title: raw.title, date: raw.date, content: raw.content };
  },
};
