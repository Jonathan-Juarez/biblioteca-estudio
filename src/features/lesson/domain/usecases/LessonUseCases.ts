import type { LessonRepository } from '../repositories/LessonRepository';

// Casos de uso de Escuela Sabática
export const LessonUseCases = (repo: LessonRepository) => ({
  getQuarterlies: () => repo.getQuarterlies(),
  getLessons: (quarterlyId: string) => repo.getLessons(quarterlyId),
  getDays: (quarterlyId: string, lessonId: string) => repo.getDays(quarterlyId, lessonId),
  getDayContent: (quarterlyId: string, lessonId: string, dayId: string) => repo.getDayContent(quarterlyId, lessonId, dayId),
});
