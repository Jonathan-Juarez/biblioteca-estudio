import type { LessonDayContent, LessonDaySummary, LessonSummary, Quarterly } from '../entities/Lesson';

// Contrato de acceso a lecciones de Escuela Sabática
export interface LessonRepository {
  getQuarterlies(): Promise<Quarterly[]>;
  getLessons(quarterlyId: string): Promise<LessonSummary[]>;
  getDays(quarterlyId: string, lessonId: string): Promise<LessonDaySummary[]>;
  getDayContent(quarterlyId: string, lessonId: string, dayId: string): Promise<LessonDayContent>;
}
