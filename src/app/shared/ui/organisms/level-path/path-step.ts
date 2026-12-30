/** Ce qui se trouve sur une marche. Tous les textes arrivent déjà traduits. */
export interface StepMark {
  readonly id: number;
  readonly label: string;
  /** Une précision, par exemple « Supprimé ». */
  readonly note: string | null;
  /** La page à ouvrir, s'il y en a une. */
  readonly link: string | null;
}

export interface PathStep {
  readonly id: number;
  readonly name: string;
  readonly detail: string;
  readonly marks: readonly StepMark[];
  /** Le texte d'une marche vide. */
  readonly emptyText: string;
}
