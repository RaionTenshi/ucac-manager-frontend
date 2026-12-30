export type AcademicYearState = 'PLANNED' | 'OPEN' | 'CLOSED';

export interface AcademicYear {
  readonly id: number;
  /** Jours du calendrier : « 2026-10-01 ». */
  readonly startDate: string;
  readonly endDate: string;
  readonly state: AcademicYearState;
  /** « 2026-2027 » */
  readonly name: string;
  /** Une promotion monte d'une classe chaque fois que ce nombre augmente de 1. */
  readonly startYear: number;
}
