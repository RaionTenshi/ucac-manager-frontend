export interface Specialty {
  readonly id: number;
  readonly name: string;
  readonly acronym: string;
  readonly deleted: boolean;
}

export type SpecialtyValues = Pick<Specialty, 'name' | 'acronym'>;
