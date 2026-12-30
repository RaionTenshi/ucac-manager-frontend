import { Situation } from '@core/auth/models/current-user';

export const SEXES = ['MALE', 'FEMALE'] as const;
export type Sex = (typeof SEXES)[number];

/** Dans les anciennes données, un nom peut manquer : voir `fullNameOf`. */
export interface PersonName {
  readonly firstName: string | null;
  readonly lastName: string | null;
}

/** Une ligne d'une liste de personnes. */
export interface PersonSummary extends PersonName {
  readonly id: number;
  /** Jour du calendrier : « 2004-05-17 ». */
  readonly birthDate: string | null;
  readonly email: string | null;
  readonly situations: readonly Situation[];
}

export interface Person extends PersonName {
  readonly id: number;
  readonly sex: Sex | null;
  readonly birthDate: string | null;
  readonly birthPlace: string | null;
  readonly primaryEmail: string | null;
  readonly secondaryEmail: string | null;
  readonly phone1: string | null;
  readonly phone2: string | null;
  readonly nationalityIds: readonly number[];
  readonly situations: readonly Situation[];
}

/** Ce qu'on envoie pour créer ou modifier une identité. */
export interface PersonValues {
  readonly lastName: string;
  readonly firstName: string;
  readonly sex: Sex;
  readonly birthDate: string | null;
  readonly birthPlace: string | null;
  readonly primaryEmail: string | null;
  readonly secondaryEmail: string | null;
  readonly phone1: string | null;
  readonly phone2: string | null;
  readonly nationalityIds: readonly number[];
}

/** Une personne déjà connue, par son numéro, ou une nouvelle, par son identité. Jamais les deux. */
export type PersonReference = { readonly personId: number } | { readonly person: PersonValues };
