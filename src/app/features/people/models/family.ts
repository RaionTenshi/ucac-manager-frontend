import { PersonName } from '@shared/models/person-name';
import { PersonReference } from './person';

export const PARENT_KINDS = ['FATHER', 'MOTHER', 'GUARDIAN'] as const;
/** Ce que le parent est pour l'étudiant : père, mère ou tuteur. */
export type ParentKind = (typeof PARENT_KINDS)[number];

/** Le lien entre un étudiant et un parent, vu depuis l'un ou depuis l'autre. */
export interface FamilyLink extends PersonName {
  /** La personne à l'autre bout du lien. */
  readonly personId: number;
  readonly kind: ParentKind;
  /** La personne à appeler en premier pour cet étudiant. */
  readonly mainContact: boolean;
  /** Faux si le lien est terminé : il ne reste que pour l'histoire. */
  readonly active: boolean;
}

export interface ParentLinkValues {
  readonly kind: ParentKind;
  readonly mainContact: boolean;
}

export type ParentLinkRequest = ParentLinkValues & PersonReference;
