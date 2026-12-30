export interface ReadinessItem {
  readonly id: number | string;
  /** Textes affichés, déjà traduits. */
  readonly label: string;
  readonly detail: string;
  /** Faux : cet élément empêche l'action. */
  readonly ready: boolean;
}
