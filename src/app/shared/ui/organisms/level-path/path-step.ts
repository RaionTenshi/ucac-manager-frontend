import { IconName } from '../../atoms/icon/icon-names';

/** Ce qui se trouve sur une marche. Tous les textes arrivent déjà traduits. */
export interface StepMark {
  readonly id: number;
  readonly label: string;
  /** Une précision, par exemple « Supprimé ». */
  readonly note: string | null;
  /** La page à ouvrir, s'il y en a une. */
  readonly link: string | null;
  /** Un autre dessin que celui de tout l'escalier : une boucle quand on refait la marche. */
  readonly icon?: IconName;
  /** Un temps passé hors du chemin : son contour est en pointillés. */
  readonly gap?: boolean;
}

export interface PathStep {
  readonly id: number;
  readonly name: string;
  readonly detail: string;
  readonly marks: readonly StepMark[];
  /** Le texte d'une marche vide. */
  readonly emptyText: string;
  /** Faux : la marche n'est pas encore atteinte, elle reste pâle. */
  readonly reached?: boolean;
}
