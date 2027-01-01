/** Un module : ce qu'on enseigne, et ce qu'il vaut. */
export interface CourseModule {
  readonly id: number;
  readonly title: string;
  readonly titleEn: string | null;
  /** `null` : pas encore connus. Jamais 0, et jamais un nombre inventé. */
  readonly credits: number | null;
}

export type CourseModuleValues = Omit<CourseModule, 'id'>;
