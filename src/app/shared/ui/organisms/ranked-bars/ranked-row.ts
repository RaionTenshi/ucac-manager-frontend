export interface RankedRow {
  readonly id: number;
  /** Textes déjà traduits. */
  readonly label: string;
  readonly detail: string;
  /** De 0 à 100, ou `null` si on ne sait pas : la barre est alors absente, pas vide. */
  readonly percent: number | null;
  readonly valueText: string;
  readonly link: {
    readonly path: string;
    readonly query: Readonly<Record<string, string | number | null>>;
  } | null;
}
