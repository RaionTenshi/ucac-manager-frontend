export interface SchoolClass {
  readonly id: number;
  readonly name: string;
  /** Sa place dans le parcours. Ne change plus après la création. */
  readonly level: number;
  readonly cycle: number;
  readonly hasSpecialties: boolean;
  readonly deleted: boolean;
}

export type SchoolClassValues = Omit<SchoolClass, 'id' | 'deleted'>;
