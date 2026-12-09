import type { LessonDayContent, LessonDaySummary, LessonSummary, Quarterly } from '../../domain/entities/Lesson';
import type { LessonRepository } from '../../domain/repositories/LessonRepository';
import { lessonRemoteSource } from '../sources/lesson_remote_source';

// Implementación concreta del repositorio de Escuela Sabática
export class LessonRepositoryImpl implements LessonRepository {
  getQuarterlies(): Promise<Quarterly[]> { return lessonRemoteSource.fetchQuarterlies(); }
  getLessons(quarterlyId: string): Promise<LessonSummary[]> { return lessonRemoteSource.fetchLessons(quarterlyId); }
  getDays(quarterlyId: string, lessonId: string): Promise<LessonDaySummary[]> { return lessonRemoteSource.fetchDays(quarterlyId, lessonId); }
  getDayContent(quarterlyId: string, lessonId: string, dayId: string): Promise<LessonDayContent> {
    return lessonRemoteSource.fetchDayContent(quarterlyId, lessonId, dayId);
  }
}
