// Entidades de dominio para Escuela Sabática
export interface Quarterly {
  readonly id: string;
  readonly title: string;
  readonly description: string;
  readonly humanDate: string;
  readonly cover?: string;
  readonly groupName?: string;
  readonly groupOrder?: number;
}

export interface LessonSummary {
  readonly id: string;
  readonly title: string;
  readonly startDate: string;
  readonly endDate: string;
  readonly cover?: string;
}

export interface LessonDaySummary {
  readonly id: string;
  readonly title: string;
  readonly date: string;
}

export interface LessonDayContent {
  readonly id: string;
  readonly title: string;
  readonly date: string;
  readonly content: string;
}
