export interface ReadinessLink {
  /** Texte affiché, déjà traduit. */
  readonly label: string;
  readonly path: readonly (string | number)[];
  readonly query?: Readonly<Record<string, string | number>>;
}

export interface ReadinessItem {
  readonly id: number | string;
  /** Textes affichés, déjà traduits. */
  readonly label: string;
  readonly detail: string;
  /** Faux : cet élément empêche l'action. */
  readonly ready: boolean;
  /** Vrai : à savoir avant l'action, sans l'empêcher. */
  readonly warning?: boolean;
  /** Où aller pour régler ce point. */
  readonly link?: ReadinessLink | null;
}
